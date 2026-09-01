import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  accountContactSchema,
  accountLinkSchema,
  createAccountLinkSchema,
  entityIdSchema,
} from "~/features/workspace/domain/contracts";
import type { WorkspaceApi } from "~/features/workspace/server/application/workspace-api.server";

import {
  destructiveWriteAnnotations,
  readOnlyAnnotations,
  result,
  writeAnnotations,
} from "./mcp-toolkit";

const accountSchema = z.object({
  email: z.email(),
  image: z.string().nullable(),
  name: z.string(),
  phoneNumber: z.string(),
  physicalAddress: z.string(),
});
const updateAccountLinkToolSchema = createAccountLinkSchema.extend({ linkId: entityIdSchema });

export function registerAccountTools(server: McpServer, api: WorkspaceApi) {
  server.registerTool(
    "get_account_settings",
    {
      annotations: readOnlyAnnotations,
      description: "Read the authenticated user's account and resume contact settings.",
      inputSchema: z.object({}),
      outputSchema: z.object({ account: accountSchema }),
      title: "Get account settings",
    },
    async () => {
      const account = await api.account.get();
      return result({ account }, `Loaded account settings for ${account.name}.`);
    },
  );

  server.registerTool(
    "list_account_links",
    {
      annotations: readOnlyAnnotations,
      description: "List portfolio, LinkedIn, GitHub, and other reusable account links.",
      inputSchema: z.object({}),
      outputSchema: z.object({ links: z.array(accountLinkSchema) }),
      title: "List account links",
    },
    async () => {
      const links = await api.account.links.list();
      return result(
        { links },
        `Found ${links.length} account link${links.length === 1 ? "" : "s"}.`,
      );
    },
  );

  server.registerTool(
    "update_account_contact",
    {
      annotations: writeAnnotations,
      description:
        "Update the authenticated user's name, phone number, and physical address without changing the login email.",
      inputSchema: accountContactSchema,
      outputSchema: z.object({ account: accountSchema }),
      title: "Update account contact",
    },
    async (input) => {
      const account = await api.account.updateContact(input);
      return result({ account }, `Updated account contact settings for ${account.name}.`);
    },
  );

  server.registerTool(
    "create_account_link",
    {
      annotations: writeAnnotations,
      description: "Create a reusable account link such as LinkedIn, GitHub, or a portfolio URL.",
      inputSchema: createAccountLinkSchema,
      outputSchema: z.object({ link: accountLinkSchema }),
      title: "Create account link",
    },
    async (input) => {
      const link = await api.account.links.create(input);
      return result({ link }, `Created account link ${link.label} (${link.id}).`);
    },
  );

  server.registerTool(
    "update_account_link",
    {
      annotations: writeAnnotations,
      description: "Update the label or URL of an owned reusable account link.",
      inputSchema: updateAccountLinkToolSchema,
      outputSchema: z.object({ link: accountLinkSchema }),
      title: "Update account link",
    },
    async ({ linkId, ...input }) => {
      const link = await api.account.links.update({ ...input, id: linkId });
      return result({ link }, `Updated account link ${link.label} (${link.id}).`);
    },
  );

  server.registerTool(
    "delete_account_link",
    {
      annotations: destructiveWriteAnnotations,
      description: "Permanently delete an owned reusable account link.",
      inputSchema: z.object({ linkId: entityIdSchema }),
      outputSchema: z.object({ id: entityIdSchema }),
      title: "Delete account link",
    },
    async ({ linkId }) => {
      const deleted = await api.account.links.delete(linkId);
      return result({ id: deleted.id }, `Deleted account link ${deleted.id}.`);
    },
  );
}
