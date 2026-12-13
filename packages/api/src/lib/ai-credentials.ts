import { prisma } from "@shipflow/database";
import { decryptSecret } from "./crypto";
import type { AiCredentials } from "./ai";

/**
 * Resolve a workspace's bring-your-own AI credentials.
 *
 * Returns `undefined` when the workspace has no key configured (or the stored
 * key can't be decrypted), in which case AI calls fall back to the platform
 * default provider/key. The decrypted key never leaves the server.
 */
export async function resolveWorkspaceAiCredentials(
  workspaceId: string | null | undefined
): Promise<AiCredentials | undefined> {
  if (!workspaceId) return undefined;

  const ws = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: {
      aiProvider: true,
      aiApiKeyEnc: true,
      aiModel: true,
      aiBaseUrl: true,
    },
  });

  if (!ws?.aiApiKeyEnc) return undefined;

  let apiKey: string;
  try {
    apiKey = decryptSecret(ws.aiApiKeyEnc);
  } catch {
    // Stored key can no longer be decrypted — fall back to platform default.
    return undefined;
  }

  return {
    provider: ws.aiProvider ?? undefined,
    apiKey,
    model: ws.aiModel ?? undefined,
    baseUrl: ws.aiBaseUrl ?? undefined,
  };
}
