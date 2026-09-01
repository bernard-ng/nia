import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  createMcpAccessTokenForCurrentUser,
  listMcpAccessTokensForCurrentUser,
  revokeMcpAccessTokenForCurrentUser,
} from "./mcp-auth.server";

export const getMcpAccessTokens = createServerFn({ method: "GET" }).handler(
  listMcpAccessTokensForCurrentUser,
);

export const createMcpAccessToken = createServerFn({ method: "POST" })
  .validator(
    z.object({
      expiresInDays: z.union([z.literal(30), z.literal(90), z.literal(365)]),
      name: z.string().trim().min(2).max(80),
    }),
  )
  .handler(async ({ data }) => createMcpAccessTokenForCurrentUser(data));

export const revokeMcpAccessToken = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => revokeMcpAccessTokenForCurrentUser(data.id));
