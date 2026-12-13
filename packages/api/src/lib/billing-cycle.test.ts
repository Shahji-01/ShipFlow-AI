import { describe, it, expect } from "vitest";
import { addMonths, advanceCycle } from "../services/billing";

describe("addMonths", () => {
  it("adds a whole month", () => {
    expect(addMonths(new Date(2026, 6, 1), 1)).toEqual(new Date(2026, 7, 1));
  });

  it("clamps the day instead of overflowing into the next month", () => {
    // Naive setMonth turns Jan 31 into Mar 3, which would drift the renewal day.
    expect(addMonths(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
    expect(addMonths(new Date(2026, 7, 31), 1)).toEqual(new Date(2026, 8, 30));
  });

  it("handles leap years", () => {
    expect(addMonths(new Date(2028, 0, 31), 1)).toEqual(new Date(2028, 1, 29));
  });

  it("rolls across a year boundary", () => {
    expect(addMonths(new Date(2026, 11, 15), 1)).toEqual(new Date(2027, 0, 15));
  });
});

describe("advanceCycle", () => {
  it("leaves a current cycle untouched", () => {
    const start = new Date(2026, 7, 1);
    const end = new Date(2026, 8, 1);
    const now = new Date(2026, 7, 12);

    expect(advanceCycle(start, end, now)).toEqual({ start, end });
  });

  it("rolls an expired cycle forward to the period containing now", () => {
    // The state seen in the UI: cycle ended Aug 1 while today is Aug 12.
    const result = advanceCycle(
      new Date(2026, 6, 1),
      new Date(2026, 7, 1),
      new Date(2026, 7, 12)
    );

    expect(result.start).toEqual(new Date(2026, 7, 1));
    expect(result.end).toEqual(new Date(2026, 8, 1));
    expect(result.end.getTime()).toBeGreaterThan(new Date(2026, 7, 12).getTime());
  });

  it("catches up across several missed months, preserving the renewal day", () => {
    const result = advanceCycle(
      new Date(2026, 0, 15),
      new Date(2026, 1, 15),
      new Date(2026, 7, 20)
    );

    expect(result.start).toEqual(new Date(2026, 7, 15));
    expect(result.end).toEqual(new Date(2026, 8, 15));
  });

  it("always returns a period that contains now", () => {
    const now = new Date(2026, 7, 12, 13, 45);
    const { start, end } = advanceCycle(
      new Date(2024, 2, 3),
      new Date(2024, 3, 3),
      now
    );

    expect(start.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(end.getTime()).toBeGreaterThan(now.getTime());
  });

  it("rebases when the stored period is degenerate", () => {
    const now = new Date(2026, 7, 12);
    const { start, end } = advanceCycle(
      new Date(2026, 7, 1),
      new Date(2026, 5, 1), // end before start
      now
    );

    expect(start).toEqual(now);
    expect(end).toEqual(addMonths(now, 1));
  });
});

/* ── subscription reconciliation on read ───────────────────────────────── */

import { vi } from "vitest";
import { BillingTier, type PrismaClient } from "@shipflow/database";
import { getOrCreateSubscription, TIER_LIMITS } from "../services/billing";

function expiredSubscription(overrides: Record<string, unknown> = {}) {
  return {
    id: "sub_1",
    workspaceId: "ws_1",
    tier: BillingTier.PRO,
    aiReviewCredits: TIER_LIMITS[BillingTier.PRO].aiReviewCredits,
    maxRepositories: TIER_LIMITS[BillingTier.PRO].maxRepositories,
    // Ended over a week ago — the state the billing page was showing.
    billingCycleStart: addMonths(new Date(), -2),
    billingCycleEnd: addMonths(new Date(), -1),
    nextRenewalDate: addMonths(new Date(), -1),
    cancelledAt: null,
    razorpaySubId: "plink_123",
    ...overrides,
  };
}

function mockDb(sub: Record<string, unknown> | null, updateCount = 1) {
  const updateMany = vi.fn().mockResolvedValue({ count: updateCount });
  const create = vi.fn().mockImplementation(({ data }) => ({ id: "new", ...data }));
  const findUnique = vi.fn().mockResolvedValue(sub);
  return {
    db: {
      billingSubscription: { findUnique, create, updateMany },
    } as unknown as PrismaClient,
    updateMany,
    create,
  };
}

describe("getOrCreateSubscription reconciliation", () => {
  it("returns a live cycle unchanged", async () => {
    const current = expiredSubscription({
      billingCycleStart: new Date(),
      billingCycleEnd: addMonths(new Date(), 1),
    });
    const { db, updateMany } = mockDb(current);

    const result = await getOrCreateSubscription(db, "ws_1");

    expect(updateMany).not.toHaveBeenCalled();
    expect(result.billingCycleEnd).toEqual(current.billingCycleEnd);
  });

  it("rolls an expired cycle forward instead of leaving it stale", async () => {
    const { db, updateMany } = mockDb(expiredSubscription());

    const result = await getOrCreateSubscription(db, "ws_1");

    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(result.billingCycleEnd.getTime()).toBeGreaterThan(Date.now());
    // Not cancelled, so it stays on Pro.
    expect(result.tier).toBe(BillingTier.PRO);
    expect(result.nextRenewalDate).toEqual(result.billingCycleEnd);
  });

  it("downgrades to FREE once a scheduled cancellation comes due", async () => {
    const { db, updateMany } = mockDb(
      expiredSubscription({ cancelledAt: addMonths(new Date(), -1) })
    );

    const result = await getOrCreateSubscription(db, "ws_1");

    expect(result.tier).toBe(BillingTier.FREE);
    expect(result.aiReviewCredits).toBe(
      TIER_LIMITS[BillingTier.FREE].aiReviewCredits
    );
    expect(result.maxRepositories).toBe(
      TIER_LIMITS[BillingTier.FREE].maxRepositories
    );
    expect(result.cancelledAt).toBeNull();
    expect(result.razorpaySubId).toBeNull();
    expect(result.nextRenewalDate).toBeNull();
    expect(updateMany).toHaveBeenCalledTimes(1);
  });

  it("guards the update on the cycle it read, to avoid double-advancing", async () => {
    const sub = expiredSubscription();
    const { db, updateMany } = mockDb(sub);

    await getOrCreateSubscription(db, "ws_1");

    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { workspaceId: "ws_1", billingCycleEnd: sub.billingCycleEnd },
      })
    );
  });

  it("defers to the winner when another request settled it first", async () => {
    const settled = expiredSubscription({
      billingCycleStart: new Date(),
      billingCycleEnd: addMonths(new Date(), 1),
    });
    const updateMany = vi.fn().mockResolvedValue({ count: 0 });
    const findUnique = vi
      .fn()
      .mockResolvedValueOnce(expiredSubscription())
      .mockResolvedValueOnce(settled);
    const db = {
      billingSubscription: { findUnique, updateMany, create: vi.fn() },
    } as unknown as PrismaClient;

    const result = await getOrCreateSubscription(db, "ws_1");

    expect(result.billingCycleEnd).toEqual(settled.billingCycleEnd);
  });

  it("creates a FREE subscription with a forward-dated cycle for new workspaces", async () => {
    const { db, create } = mockDb(null);

    const result = await getOrCreateSubscription(db, "ws_new");

    expect(create).toHaveBeenCalledTimes(1);
    expect(result.tier).toBe(BillingTier.FREE);
    expect(result.billingCycleEnd.getTime()).toBeGreaterThan(Date.now());
  });
});
