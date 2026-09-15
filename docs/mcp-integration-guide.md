# MCP integration architecture and reusable guide

This document explains how MCP is integrated into Nia and turns the same design into a reusable
implementation guide. It documents the repository as of September 1, 2026.

## Executive summary

Nia treats MCP as another delivery surface over the application, not as a second backend. The web
interface and MCP server both call one actor-aware, namespaced internal API. Feature services own
authorization and business rules, repositories own persistence, and MCP code is limited to bearer
authentication, transport, tool definitions, protocol annotations, and response projection.

```text
Browser -> server function -> app actor ----\
                                           createApi(actor)
MCP client -> /mcp -> token -> MCP actor --/       |
                                                   v
                                      feature service -> repository -> PostgreSQL/S3
```

This prevents two implementations of operations such as `create_opportunity`,
`create_application`, `update_application_status`, and `set_requirement_completed`. A business
rule fixed in a feature service or repository is therefore fixed for both the app and MCP.

## What Nia implemented

### One internal API, two adapters

`src/core/api/api.server.ts` creates the complete internal API from an `Actor` and namespaces it by
domain:

- `account`
- `applications`
- `career`
- `dashboard`
- `documents`
- `onboarding`
- `opportunities`
- `profiles`

The app adapter authenticates the browser session and calls `createApi(createAppActor())`. The MCP
adapter authenticates a bearer token and calls `createApi(createMcpActor(...))`.

The adapters do not contain domain behavior. Their responsibilities are:

| Layer | Responsibility |
| --- | --- |
| Feature contracts | Zod input and output schemas using domain vocabulary |
| Feature services | Authorization, validation, orchestration, and business rules |
| Feature repositories | Owner-scoped PostgreSQL/S3 access and transactions |
| App server functions | Translate TanStack requests into internal API calls |
| MCP tools | Translate MCP calls into the same internal API calls |
| HTTP handler | Authenticate, create a caller-specific server, and run the MCP transport |

### Feature locality

Each domain keeps its application logic together:

```text
src/features/opportunities/
  opportunity.contracts.ts
  opportunity.functions.ts
  opportunity.service.server.ts
  opportunity.repository.server.ts
  components/
  loaders/
  pages/
```

MCP remains under `src/core/mcp` because it is a protocol surface across multiple domains, not a
business feature. Tool registrars are split by domain so there is no MCP god module:

```text
src/core/mcp/
  auth.server.ts
  handler.server.ts
  mcp.functions.ts
  mcp.server.ts
  tools/
    account-tools.server.ts
    application-tools.server.ts
    career-tools.server.ts
    dashboard-tools.server.ts
    opportunity-tools.server.ts
    profile-tools.server.ts
    toolkit.server.ts
```

### Actor-based authorization

An actor carries the authenticated user, calling channel, credential ID, and permissions:

```ts
type Actor = {
  channel: "app" | "mcp" | "system";
  credentialId?: string;
  permissions: ReadonlySet<"workspace:read" | "workspace:write">;
  userId: string;
};
```

Every service method runs through `runAction(actor, permission, action)`. Reads require
`workspace:read`; mutations require `workspace:write`. `AsyncLocalStorage` binds the actor during
the action so existing repositories can resolve the current user without accepting a user ID from
tool input.

This creates two independent controls:

1. The server rejects an operation when the credential lacks its required scope.
2. The MCP client decides whether to ask the person for approval before invoking a write tool.

Tool annotations and server instructions help the client classify operations, but annotations are
hints—not server-side authorization. The server must always enforce permissions itself.

### Deliberately smaller MCP surface

`createMcp` projects the internal API into the MCP-eligible surface. Nia currently registers 40
tools across dashboard, account contact and links, career facts, profiles, opportunities,
applications, and requirements.

The following remain outside MCP:

- documents and document metadata
- document upload, download, and deletion
- authentication and account-email changes
- onboarding
- MCP-token administration
- resume/document generation

The document domain is omitted from `createMcp`, and the other exclusions are enforced by the
registered tool allowlist—not only by natural-language instructions. Tool-registration tests also
assert that no document tool can be discovered or invoked.

### Tool design

Nia's tools follow these conventions:

- Stable `snake_case` names such as `list_applications` and `update_application_status`.
- Separate list, detail, workflow mutation, and destructive operations.
- Explicit identifier names such as `applicationId`, `opportunityId`, and `requirementId`.
- Shared feature schemas where app and MCP inputs mean the same thing.
- MCP-specific schemas where the protocol needs a clearer or smaller representation.
- Bounded pagination and filtering on list tools.
- An `outputSchema` for every tool and matching `structuredContent` in every successful response.
- A short text result for conversational clients in addition to structured data.
- Affected IDs in mutation results so an agent can report and continue reliably.
- `readOnlyHint`, `destructiveHint`, and `openWorldHint` annotations on every tool.

Read tools are safe to run automatically. All mutations have `readOnlyHint: false`; delete tools
also have `destructiveHint: true`. `openWorldHint` is false because tools operate only inside the
authenticated Nia account.

The server instructions tell an agent to list before getting or writing when an ID is unknown,
request approval for writes, report affected IDs, and avoid excluded domains.

### Data minimization

MCP output is not automatically identical to an internal domain object. For example:

- `list_profiles` omits contact details.
- `get_profile` returns selected profile content but removes unselected career-library entries.
- dashboard output returns only the user ID/name and relevant counts.
- pagination prevents accidental bulk context expansion.

This keeps model context smaller and avoids exposing information unrelated to the current tool.

### Streamable HTTP transport

Nia exposes `GET`, `POST`, and `DELETE` at `/mcp` and uses the MCP SDK's Web Standard Streamable
HTTP transport. It creates a fresh MCP server for each authenticated request and runs with:

- stateless mode (`sessionIdGenerator: undefined`)
- JSON responses (`enableJsonResponse: true`)
- no resumability or server-side MCP session store
- `Cache-Control: no-store`
- `X-Content-Type-Options: nosniff`

Stateless JSON mode fits Nia because its tools are request/response operations backed by durable
database state. It is easy to host inside the SSR application and scale horizontally. Stateful
sessions or SSE should be introduced only if future tools need progress notifications,
subscriptions, resumability, sampling, or other server-to-client interaction.

### Personal access tokens

The settings page creates one MCP token per client. Nia:

- generates 32 random bytes and encodes them as base64url
- prefixes tokens with `nia_mcp_` for identification
- displays the raw token exactly once
- stores only its SHA-256 hash and a short display prefix
- records owner, scopes, expiry, revocation, and last use
- rejects malformed, expired, revoked, or read-unscoped tokens
- throttles `lastUsedAt` writes to once per 15 minutes

This is a pragmatic authentication scheme for a private/self-hosted application and explicitly
configured clients. It is not the full MCP OAuth authorization flow. A public or generally
interoperable HTTP server should implement MCP authorization discovery and OAuth rather than copy
the personal-token flow unchanged.

### Client-side approval policy

The checked-in client configuration reads the bearer token from an environment variable and uses a
"writes" approval policy. The raw token is never committed. This realizes the product rule:

- reads can run automatically
- every mutation requires client-side user approval

Approval is a client policy, not a bearer-token property. A token with write scope technically can
write when presented directly, so server authorization, ownership checks, audit data, and client
approval must not be confused with each other.

### Test strategy

Tests live under `tests/`, mirroring `src/`:

- `tests/core/mcp/auth.test.ts` covers token entropy, hashing, parsing, expiry, revocation, and scopes.
- `tests/core/api/actor.test.ts` covers scope-to-permission mapping and actor context isolation.
- `tests/core/mcp/nia-mcp.test.ts` connects a real SDK client and server through the in-memory
  transport, lists tools, checks annotations, validates projections, rejects invalid inputs, and
  invokes every approved mutation contract.
- `tests/core/architecture/architecture.test.ts` keeps MCP in core, requires `.server.ts` for
  server-only files, and guards feature/service/repository boundaries.

The in-memory protocol test is valuable because it verifies generated JSON schemas and actual MCP
serialization without opening a port or requiring a database.

## Reusable integration guide

### 1. Start with capabilities, not database tables

Inventory the actions already available in the product. For each candidate, decide:

| Question | Example |
| --- | --- |
| What user outcome does it provide? | Create an application from an opportunity |
| Is it read-only, mutating, or destructive? | Mutating |
| What permission is required? | `applications:write` |
| What data should be returned? | The updated application and its ID |
| Does it need explicit approval? | Yes |
| Is any field or related resource excluded? | Document bodies |

Do not expose every table as CRUD. Prefer operations in the product's ubiquitous language, and
separate important state transitions from broad updates. `update_application_status` is clearer and
safer than a generic update that can silently alter workflow status.

### 2. Establish one application API

Before adding MCP, make the business layer callable independently from HTTP routes or UI
components:

```ts
export function createApi(actor: Actor) {
  return {
    applications: createApplicationService(actor),
    opportunities: createOpportunityService(actor),
    profiles: createProfileService(actor),
  };
}
```

Keep the responsibilities strict:

- Controllers/server functions translate a transport request.
- Contracts validate domain input.
- Services enforce permission and business rules.
- Repositories enforce ownership and persistence invariants.
- Pages and MCP tools never import repositories directly.

If the app and MCP paths call different services, duplication has already begun.

### 3. Introduce an actor boundary

Represent the caller once and pass it to the application API:

```ts
type Permission = "workspace:read" | "workspace:write";

type Actor = {
  channel: "app" | "mcp" | "system";
  userId: string;
  permissions: ReadonlySet<Permission>;
  credentialId?: string;
};

function assertPermission(actor: Actor, permission: Permission) {
  if (!actor.permissions.has(permission)) throw new Error("Forbidden");
}
```

Require the permission inside each service operation, not only in the route or tool. Then add owner
conditions to repository reads, updates, and deletes. Never accept the owner/user ID from model
input.

Use request-local context only when it simplifies an existing repository API. Explicitly passing
the actor or user ID is also valid and can be easier to reason about in a new codebase.

### 4. Choose the transport from the deployment model

- Use **stdio** when one local client launches one local server process. Read secrets from the
  process environment and write logs only to stderr.
- Use **Streamable HTTP** when MCP is part of an existing web application, serves remote clients, or
  needs normal HTTP authentication and deployment.
- Use **stateless HTTP** for independent request/response tools backed by durable state.
- Use **stateful HTTP/SSE** only when sessions, resumability, subscriptions, progress, or
  server-initiated requests justify the operational cost.

Nia uses `@modelcontextprotocol/sdk` v1 and constructs a Web Standard transport per request. The
current official TypeScript SDK documentation uses split packages and `createMcpHandler` for new
HTTP servers. Keep transport code in one adapter file, follow the API for the SDK version you pin,
and do not let SDK imports spread into domain services.

Official references:

- [MCP TypeScript SDK server guide](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/server.md)
- [MCP TypeScript SDK HTTP serving guide](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/serving/http.md)
- [MCP Streamable HTTP specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)

### 5. Design authentication for the deployment

For a controlled local or self-hosted product, a scoped personal access token can be sufficient:

1. Generate at least 256 bits of randomness.
2. Show the raw token once.
3. Store only a one-way hash, short prefix, owner, scopes, expiry, revocation, and audit timestamps.
4. Require TLS whenever the token leaves localhost.
5. Use constant-format bearer parsing and generic unauthorized responses.
6. Create separate credentials per client and make revocation immediate.

For a public remote MCP server, implement the MCP OAuth resource-server requirements, including
protected-resource metadata and authorization-server discovery. Do not label a custom bearer-token
endpoint as protocol-compliant OAuth.

See the [MCP authorization specification](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

### 6. Project the API into an explicit MCP surface

Create an allowlist rather than passing the complete application API into protocol code:

```ts
export function createMcp(actor: Actor) {
  const api = createApi(actor);
  return {
    applications: {
      create: api.applications.create,
      get: api.applications.get,
      list: api.applications.list,
      setStatus: api.applications.setStatus,
    },
    opportunities: {
      create: api.opportunities.create,
      get: api.opportunities.get,
      list: api.opportunities.list,
    },
  };
}
```

An explicit projection gives code review a single place to answer, “Can an MCP client reach this?”
Still enforce permissions inside services; omission is defense in depth, not authorization.

### 7. Register small, well-described tools

Organize registrars by domain and reuse application contracts where semantics match:

```ts
server.registerTool(
  "update_application_status",
  {
    title: "Update application status",
    description: "Set an owned application's workflow status and append status history.",
    inputSchema: z.object({
      applicationId: z.uuid(),
      status: applicationStatusSchema,
    }),
    outputSchema: z.object({ application: applicationDetailSchema }),
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  async ({ applicationId, status }) => {
    const application = await api.applications.setStatus({ id: applicationId, status });
    return {
      content: [{ type: "text", text: `Updated application ${application.id}.` }],
      structuredContent: { application },
    };
  },
);
```

Tool descriptions should state preconditions and side effects. Server instructions should explain
cross-tool workflows such as “list before get when the ID is unknown”; they should not repeat every
tool description.

The MCP specification defines annotations as advisory hints. Classify them truthfully, but never
use them as the only security control. See the official
[tool schema and annotation reference](https://modelcontextprotocol.io/specification/2025-11-25/schema#toolannotations).

### 8. Return model-friendly, machine-checkable results

For successful calls, return both:

- concise text that tells the agent what happened
- `structuredContent` matching the declared `outputSchema`

For writes, include affected IDs and the resulting state. For lists, include `total`, `hasMore`, and
`nextOffset` or a cursor. Avoid returning entire internal aggregates when the caller needs only a
summary.

Treat expected failures as tool errors with safe, actionable messages. Keep stack traces, SQL,
tokens, and internal infrastructure details in server logs rather than tool output.

### 9. Wire a thin endpoint

The endpoint should do only the following:

1. Validate Host/Origin according to the deployment.
2. Authenticate the request.
3. Convert credential scopes into an actor.
4. Build a caller-specific MCP surface.
5. Delegate the request to the SDK transport/handler.
6. Return no-store responses and generic transport errors.

Keep database pools and other expensive stateless dependencies at module scope. Keep caller state
inside the request actor.

Local HTTP servers need Host validation to prevent DNS rebinding. Public deployments also need TLS,
an explicit reverse-proxy trust model, Origin policy where applicable, request-size limits, rate
limits, and timeouts. The official TypeScript SDK's
[deployment guidance](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/server.md#deployment)
describes the available Host-validation helpers.

### 10. Configure approval in the client

Mark every read and write correctly, then configure the MCP host so write tools require approval.
The exact configuration is client-specific. Verify it empirically: a read should run without a
prompt, while create, update, attach/detach, completion, status, and delete operations should prompt.

Do not write “ask for approval” only in the server instructions and assume it is enforced. The host
must implement the approval policy.

### 11. Test through the protocol

Use at least four layers:

1. **Contract tests** — valid/invalid Zod or JSON Schema inputs.
2. **Authorization tests** — missing, malformed, expired, revoked, read-only, and cross-owner cases.
3. **Protocol tests** — real MCP client and server over an in-memory transport; list and call tools.
4. **HTTP tests** — bearer authentication, headers, status codes, and transport behavior.

For every tool, verify:

- discoverable name and description
- input validation
- output schema and structured result
- correct annotations
- required permission
- owner scoping
- excluded/sensitive fields
- expected side effects and affected IDs

Also add an architecture test that prevents UI/MCP adapters from importing repositories directly.

### 12. Add a new tool without duplication

Use this sequence whenever a new capability is approved:

1. Define or update the feature contract.
2. Implement persistence in the feature repository.
3. Implement the use case and permission in the feature service.
4. Expose it from the feature namespace in `createApi`.
5. Make the app server function call that API method.
6. Decide explicitly whether MCP is allowed to reach it.
7. Add it to the MCP projection only when allowed.
8. Register a small MCP tool with clear schemas and annotations.
9. Add protocol, permission, ownership, and projection tests.
10. Update the capability inventory and client documentation.

If steps 2–4 already exist for the app, MCP integration should begin at step 6. Do not reimplement
the use case in the tool handler.

## Production readiness checklist

- [ ] Tool inventory and exclusions approved by the product/domain owner.
- [ ] Every tool maps to an internal use case, not direct persistence code.
- [ ] Caller identity never comes from tool arguments.
- [ ] Permissions are enforced inside the application service.
- [ ] Repository queries are owner-scoped.
- [ ] Raw credentials are never stored or logged.
- [ ] Public HTTP authorization follows the MCP OAuth specification.
- [ ] TLS, Host/Origin validation, body limits, timeouts, and rate limits are configured.
- [ ] Tool annotations are accurate and client approval behavior is tested.
- [ ] List results are bounded and detail results are projected.
- [ ] Writes return affected IDs and auditable outcomes.
- [ ] Destructive operations have stronger confirmation and tests.
- [ ] Protocol errors do not leak internal details.
- [ ] In-memory protocol tests cover every registered tool.
- [ ] HTTP integration tests cover authentication and transport headers.
- [ ] SDK and protocol versions are pinned, monitored, and upgraded through the transport adapter.

## Anti-patterns to avoid

- A second MCP-only service layer that copies app business logic.
- Tool handlers importing the ORM or S3 client directly.
- A single giant file registering every domain's tools.
- Generic `update_record` tools that bypass domain transitions and invariants.
- Trusting client-supplied `userId`, tenant ID, role, or scope.
- Returning full database rows by default.
- Treating tool annotations or prompt instructions as authorization.
- Storing raw long-lived bearer tokens.
- Exposing a public custom-token endpoint without documenting that it is not MCP OAuth.
- Choosing stateful transport before a concrete session/resumability requirement exists.
