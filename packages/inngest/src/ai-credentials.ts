import prisma from "@shipflow/database";
import { decryptSecret } from "./crypto";
import type { AiCredentials } from "./ai";

/**
 * Resolve a workspace's bring-your-own AI credentials for workflow functions.
 *
 * Returns `undefined` when no key is configured (or it can't be decrypted), in
 * which case AI calls fall back to the platform default provider/key.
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
    return undefined;
  }

  return {
    provider: ws.aiProvider ?? undefined,
    apiKey,
    model: ws.aiModel ?? undefined,
    baseUrl: ws.aiBaseUrl ?? undefined,
  };
}
