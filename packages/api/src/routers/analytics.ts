import { z } from "zod";
import {
  ApprovalStatus,
  FeaturePhase,
  IssueCategory,
  ReviewStatus,
} from "@shipflow/database";
import { createTRPCRouter, workspaceProcedure } from "../trpc";

const ALL_PHASES: FeaturePhase[] = [
  FeaturePhase.DISCOVERY,
  FeaturePhase.PLANNING,
  FeaturePhase.DEVELOPMENT,
  FeaturePhase.AI_REVIEW,
  FeaturePhase.HUMAN_APPROVAL,
  FeaturePhase.SHIPPED,
  FeaturePhase.FIX_NEEDED,
];

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Analytics router — aggregates delivery-lifecycle metrics for a workspace.
 *
 * Surfaces feature throughput, average cycle time, AI-review pass rate, and
 * blocking-issue rate so teams can see how their delivery pipeline performs.
 */
export const analyticsRouter = createTRPCRouter({
  getMetrics: workspaceProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        // Lookback window for throughput, in days.
        windowDays: z.number().int().min(1).max(365).default(30),
      })
    )
    .query(async ({ ctx, input }) => {
      const windowStart = new Date(
        Date.now() - input.windowDays * MS_PER_DAY
      );

      // Feature counts by phase across the workspace.
      const grouped = await ctx.db.featureRequest.groupBy({
        by: ["phase"],
        where: { project: { workspaceId: input.workspaceId } },
        _count: { _all: true },
      });

      const featuresByPhase = Object.fromEntries(
        ALL_PHASES.map((p) => [p, 0])
      ) as Record<FeaturePhase, number>;
      for (const row of grouped) {
        featuresByPhase[row.phase] = row._count._all;
      }

      const totalFeatures = Object.values(featuresByPhase).reduce(
        (a, b) => a + b,
        0
      );

      // Shipped features for cycle-time and throughput calculations.
      //
      // The ship timestamp comes from the APPROVED approval that performed the
      // HUMAN_APPROVAL → SHIPPED transition (written in the same transaction as
      // the phase change, so it is authoritative). `updatedAt` was used before,
      // which is wrong: it bumps on *any* later edit, so cycle time actually
      // measured "creation → last touched" and editing an old shipped feature
      // made it reappear in the 30-day throughput count.
      const shippedFeatures = await ctx.db.featureRequest.findMany({
        where: {
          phase: FeaturePhase.SHIPPED,
          project: { workspaceId: input.workspaceId },
        },
        select: {
          createdAt: true,
          approvals: {
            where: { status: ApprovalStatus.APPROVED, decidedAt: { not: null } },
            orderBy: { decidedAt: "desc" },
            take: 1,
            select: { decidedAt: true },
          },
        },
      });

      // Features shipped before approvals were recorded (or via direct data
      // edits) have no trustworthy ship date. They are reported separately
      // rather than silently averaged in with a fabricated timestamp.
      const cycleTimes: number[] = [];
      let shippedInWindow = 0;
      let shippedWithoutDate = 0;

      for (const feature of shippedFeatures) {
        const shippedAt = feature.approvals[0]?.decidedAt;
        if (!shippedAt) {
          shippedWithoutDate += 1;
          continue;
        }
        if (shippedAt >= windowStart) shippedInWindow += 1;
        cycleTimes.push(
          (shippedAt.getTime() - feature.createdAt.getTime()) / MS_PER_DAY
        );
      }

      // Null (not 0) when nothing has shipped — "0d" read as an instant cycle.
      const avgCycleTimeDays =
        cycleTimes.length > 0
          ? Math.round(
              (cycleTimes.reduce((a, b) => a + b, 0) / cycleTimes.length) * 10
            ) / 10
          : null;

      // AI review aggregates (scoped to this workspace's repositories).
      // Counted in the database rather than by loading every review and its
      // issues into memory.
      const reviewScope = {
        pullRequest: {
          repository: { project: { workspaceId: input.workspaceId } },
        },
      };

      // Review metrics are limited to the lookback window: reviews by when they
      // were requested (`createdAt`), completions and the derived rates by when
      // they finished (`completedAt`, always written alongside status COMPLETED).
      // Lifetime totals come back alongside them for context.
      const [
        totalReviews,
        completedReviews,
        reviewsWithBlocking,
        totalReviewsAllTime,
        completedReviewsAllTime,
      ] = await Promise.all([
        ctx.db.aIReview.count({
          where: { ...reviewScope, createdAt: { gte: windowStart } },
        }),
        ctx.db.aIReview.count({
          where: {
            ...reviewScope,
            status: ReviewStatus.COMPLETED,
            completedAt: { gte: windowStart },
          },
        }),
        ctx.db.aIReview.count({
          where: {
            ...reviewScope,
            status: ReviewStatus.COMPLETED,
            completedAt: { gte: windowStart },
            issues: { some: { category: IssueCategory.BLOCKING } },
          },
        }),
        ctx.db.aIReview.count({ where: reviewScope }),
        ctx.db.aIReview.count({
          where: { ...reviewScope, status: ReviewStatus.COMPLETED },
        }),
      ]);

      // Null (not 0) with no completed reviews in the window, so the UI can show
      // "—" instead of "0%", which read as though every review had failed.
      const passRate =
        completedReviews > 0
          ? Math.round(
              ((completedReviews - reviewsWithBlocking) / completedReviews) * 100
            )
          : null;
      const blockingRate =
        completedReviews > 0
          ? Math.round((reviewsWithBlocking / completedReviews) * 100)
          : null;

      return {
        windowDays: input.windowDays,
        // Lifetime figures: a total, and a snapshot of where features sit now.
        totalFeatures,
        featuresByPhase,
        shipped: {
          total: shippedFeatures.length,
          inWindow: shippedInWindow,
          /** Shipped features with a recorded approval date (basis of the average). */
          measured: cycleTimes.length,
          /** Shipped features with no recorded approval date. */
          missingDate: shippedWithoutDate,
          avgCycleTimeDays,
        },
        // All review figures below cover the last `windowDays` days.
        reviews: {
          total: totalReviews,
          completed: completedReviews,
          withBlocking: reviewsWithBlocking,
          passRate, // percentage 0-100, or null when there is nothing to rate
          blockingRate,
          allTime: {
            total: totalReviewsAllTime,
            completed: completedReviewsAllTime,
          },
        },
      };
    }),
});
