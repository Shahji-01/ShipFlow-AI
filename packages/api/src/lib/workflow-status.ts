import { WorkflowStatus, type PrismaClient, type Workflow } from "@shipflow/database";

/**
 * Workflow stall detection.
 *
 * A workflow row is only moved to a terminal state by the Inngest function that
 * owns it (COMPLETED on success, FAILED via `onFailure`). That leaves one hole:
 * when a run disappears without executing either path — cancelled from the
 * Inngest dashboard, cancelled via `cancelOn`, lost to a dev-server restart, or
 * killed mid-step — the row stays RUNNING forever and the UI polls it into an
 * indefinite "Generating…" spinner.
 *
 * Every workflow step calls `updateWorkflowProgress`, which touches `updatedAt`,
 * so a live run always has a recent heartbeat. If a non-terminal workflow has
 * not been touched within STALE_AFTER_MS, the run is gone and we reconcile it to
 * FAILED. FAILED (rather than CANCELLED) is deliberate: it is the status
 * `workflow.retry` accepts, so the user can retry from the UI.
 */

/**
 * Heartbeat window before a non-terminal workflow is treated as abandoned.
 * Generous enough to cover a slow AI step (the decompose step can legitimately
 * run for a minute or two) plus Inngest's retry backoff.
 */
export const STALE_AFTER_MS = 5 * 60 * 1000;

export const STALLED_MESSAGE =
  "Task generation stopped responding — the background job was cancelled or interrupted before it finished.";

type WorkflowLike = Pick<
  Workflow,
  "id" | "status" | "updatedAt" | "createdAt" | "errorMessage" | "completedAt"
>;

/** Whether a workflow is in a non-terminal status. */
export function isActiveStatus(status: WorkflowStatus): boolean {
  return status === WorkflowStatus.RUNNING || status === WorkflowStatus.PENDING;
}

/** Whether a non-terminal workflow has missed its heartbeat window. */
export function isStalled(
  workflow: WorkflowLike,
  now: Date = new Date()
): boolean {
  if (!isActiveStatus(workflow.status)) return false;
  const lastHeartbeat = workflow.updatedAt ?? workflow.createdAt;
  return now.getTime() - lastHeartbeat.getTime() > STALE_AFTER_MS;
}

/**
 * Flip an abandoned workflow to FAILED so the UI can render a real error state
 * and offer a retry. Returns the effective workflow to serve to the client:
 * unchanged when still healthy, or the reconciled terminal version when stale.
 *
 * The write is guarded on the status still being non-terminal, so it can never
 * clobber a genuine COMPLETED/CANCELLED result that landed concurrently.
 */
export async function reconcileStalledWorkflow<T extends WorkflowLike>(
  db: PrismaClient,
  workflow: T,
  message: string = STALLED_MESSAGE
): Promise<T & { stalled: boolean }> {
  if (!isStalled(workflow)) {
    return { ...workflow, stalled: false };
  }

  const completedAt = new Date();

  const updated = await db.workflow.updateMany({
    where: {
      id: workflow.id,
      status: { in: [WorkflowStatus.RUNNING, WorkflowStatus.PENDING] },
    },
    data: {
      status: WorkflowStatus.FAILED,
      errorMessage: message,
      completedAt,
    },
  });

  // Another writer reached a terminal state first — keep their result.
  if (updated.count === 0) {
    const fresh = await db.workflow.findUnique({ where: { id: workflow.id } });
    return { ...workflow, ...(fresh ?? {}), stalled: false };
  }

  return {
    ...workflow,
    status: WorkflowStatus.FAILED,
    errorMessage: message,
    completedAt,
    stalled: true,
  };
}
