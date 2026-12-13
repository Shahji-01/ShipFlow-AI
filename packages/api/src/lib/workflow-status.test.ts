import { describe, it, expect, vi } from "vitest";
import {
  STALE_AFTER_MS,
  isActiveStatus,
  isStalled,
  reconcileStalledWorkflow,
} from "./workflow-status";
import { WorkflowStatus, type PrismaClient } from "@shipflow/database";

/** Minimal mock PrismaClient exposing only the workflow methods used here. */
function mockDb(
  updateMany: ReturnType<typeof vi.fn>,
  findUnique: ReturnType<typeof vi.fn> = vi.fn()
): PrismaClient {
  return {
    workflow: { updateMany, findUnique },
  } as unknown as PrismaClient;
}

/** The subset of Workflow fields the stall helpers read. */
interface TestWorkflow {
  id: string;
  status: WorkflowStatus;
  updatedAt: Date;
  createdAt: Date;
  errorMessage: string | null;
  completedAt: Date | null;
}

function workflow(overrides: Partial<TestWorkflow> = {}): TestWorkflow {
  const now = new Date();
  return {
    id: "wf_1",
    status: WorkflowStatus.RUNNING,
    updatedAt: now,
    createdAt: now,
    errorMessage: null,
    completedAt: null,
    ...overrides,
  };
}

const stale = () => new Date(Date.now() - STALE_AFTER_MS - 1_000);

describe("isActiveStatus", () => {
  it("treats RUNNING and PENDING as active", () => {
    expect(isActiveStatus(WorkflowStatus.RUNNING)).toBe(true);
    expect(isActiveStatus(WorkflowStatus.PENDING)).toBe(true);
  });

  it("treats terminal statuses as inactive", () => {
    expect(isActiveStatus(WorkflowStatus.COMPLETED)).toBe(false);
    expect(isActiveStatus(WorkflowStatus.FAILED)).toBe(false);
    expect(isActiveStatus(WorkflowStatus.CANCELLED)).toBe(false);
  });
});

describe("isStalled", () => {
  it("is false while the run keeps sending heartbeats", () => {
    expect(isStalled(workflow())).toBe(false);
  });

  it("is true once a running workflow misses the heartbeat window", () => {
    expect(isStalled(workflow({ updatedAt: stale() }))).toBe(true);
  });

  it("never flags an already terminal workflow", () => {
    expect(
      isStalled(
        workflow({ status: WorkflowStatus.COMPLETED, updatedAt: stale() })
      )
    ).toBe(false);
    expect(
      isStalled(
        workflow({ status: WorkflowStatus.CANCELLED, updatedAt: stale() })
      )
    ).toBe(false);
  });

  it("falls back to createdAt when updatedAt is absent", () => {
    // Prisma types updatedAt as non-null, but the helper is defensive about it.
    const missingUpdatedAt = {
      ...workflow({ createdAt: stale() }),
      updatedAt: undefined as unknown as Date,
    };
    expect(isStalled(missingUpdatedAt)).toBe(true);
  });
});

describe("reconcileStalledWorkflow", () => {
  it("leaves a healthy running workflow untouched", async () => {
    const updateMany = vi.fn();
    const result = await reconcileStalledWorkflow(mockDb(updateMany), workflow());

    expect(updateMany).not.toHaveBeenCalled();
    expect(result.status).toBe(WorkflowStatus.RUNNING);
    expect(result.stalled).toBe(false);
  });

  it("marks an abandoned run as FAILED so the UI can explain it", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const db = mockDb(updateMany);

    const result = await reconcileStalledWorkflow(
      db,
      workflow({ updatedAt: stale() }),
      "boom"
    );

    expect(result.status).toBe(WorkflowStatus.FAILED);
    expect(result.errorMessage).toBe("boom");
    expect(result.completedAt).toBeInstanceOf(Date);
    expect(result.stalled).toBe(true);

    // Guarded so a concurrent terminal write is never clobbered.
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "wf_1",
          status: {
            in: [WorkflowStatus.RUNNING, WorkflowStatus.PENDING],
          },
        },
      })
    );
  });

  it("keeps the winning result when another writer finished first", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 0 });
    const findUnique = vi.fn().mockResolvedValue(
      workflow({ status: WorkflowStatus.COMPLETED, errorMessage: null })
    );

    const result = await reconcileStalledWorkflow(
      mockDb(updateMany, findUnique),
      workflow({ updatedAt: stale() })
    );

    expect(result.status).toBe(WorkflowStatus.COMPLETED);
    expect(result.stalled).toBe(false);
  });

  it("does not touch workflows that already reached a terminal state", async () => {
    const updateMany = vi.fn();

    const result = await reconcileStalledWorkflow(
      mockDb(updateMany),
      workflow({ status: WorkflowStatus.CANCELLED, updatedAt: stale() })
    );

    expect(updateMany).not.toHaveBeenCalled();
    expect(result.status).toBe(WorkflowStatus.CANCELLED);
    expect(result.stalled).toBe(false);
  });
});
