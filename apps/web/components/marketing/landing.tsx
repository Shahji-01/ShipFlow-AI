"use client";

import React from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import type { Variants } from "framer-motion";
import VideoPlayerDynamic from "./remotion/VideoPlayerDynamic";
import WorkflowPlayerDynamic from "./remotion/WorkflowPlayerDynamic";

const EASE = [0.16, 1, 0.3, 1] as const;

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};

const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 16 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE },
  },
};

const viewport = { once: true, margin: "-80px" } as const;

/* ── Shared section head ──────────────────────────────── */

function SectionHead({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  align?: "center" | "left";
}) {
  const isCenter = align === "center";
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={viewport}
      variants={stagger}
      className={
        isCenter ? "mx-auto max-w-3xl text-center" : "max-w-2xl text-left"
      }
    >
      <motion.span
        variants={fadeUp}
        className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary backdrop-blur-sm"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        {eyebrow}
      </motion.span>
      <motion.h2
        variants={fadeUp}
        className="mt-5 font-display text-3xl font-bold tracking-tight text-foreground text-balance [overflow-wrap:anywhere] sm:text-4xl lg:text-5xl"
      >
        {title}
      </motion.h2>
      <motion.p
        variants={fadeUp}
        className={`mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg ${
          isCenter ? "mx-auto" : ""
        }`}
      >
        {description}
      </motion.p>
    </motion.div>
  );
}

/* ── Product frame (no fake browser chrome) ───────────── */

const pipelineCols = [
  {
    name: "Backlog",
    accent: "bg-muted-foreground/40",
    cards: ["OAuth login flow", "Export to CSV"],
  },
  {
    name: "In Progress",
    accent: "bg-primary",
    cards: ["Realtime presence", "Billing webhooks"],
  },
  { name: "Review", accent: "bg-warning", cards: ["Search v2"] },
  { name: "Shipped", accent: "bg-success", cards: ["Dark mode", "Audit log"] },
];

function ProductFrame() {
  return (
    <div className="panel-glow relative overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border bg-secondary/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-gradient text-white">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
              />
            </svg>
          </span>
          <span className="font-display text-sm font-semibold text-foreground">
            Delivery pipeline
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
          Live · Sprint 14
        </span>
      </div>
      <div className="bg-background/40 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {pipelineCols.map((col) => (
            <div
              key={col.name}
              className="rounded-xl border border-border bg-secondary/50 p-3"
            >
              <div className="mb-3 flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${col.accent}`} />
                <span className="text-xs font-medium text-muted-foreground">
                  {col.name}
                </span>
                <span className="ml-auto text-xs text-muted-foreground/60">
                  {col.cards.length}
                </span>
              </div>
              <div className="space-y-2">
                {col.cards.map((card) => (
                  <div
                    key={card}
                    className="rounded-lg border border-border bg-card p-2.5 shadow-notion transition-colors hover:border-primary/40"
                  >
                    <div className="text-xs font-medium text-foreground">
                      {card}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="h-1 w-8 rounded-full bg-primary/50" />
                      <span className="h-1 w-5 rounded-full bg-border" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TiltFrame({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(y, [0, 1], [6, -6]), {
    stiffness: 150,
    damping: 20,
  });
  const rotateY = useSpring(useTransform(x, [0, 1], [-6, 6]), {
    stiffness: 150,
    damping: 20,
  });

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set((e.clientX - rect.left) / rect.width);
    y.set((e.clientY - rect.top) / rect.height);
  }
  function onLeave() {
    x.set(0.5);
    y.set(0.5);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX, rotateY, transformPerspective: 1400 }}
      className="relative [transform-style:preserve-3d]"
    >
      <div
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.5rem] bg-brand-gradient opacity-25 blur-3xl"
        aria-hidden="true"
      />
      {children}
    </motion.div>
  );
}

/* ── Hero ─────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="noise relative overflow-hidden px-6 pb-20 pt-36 sm:pt-40">
      {/* Atmospheric background stack */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="bg-hero-beam absolute inset-x-0 top-[-8rem] mx-auto h-[46rem] w-[min(100rem,150%)]"
          style={{ animation: "beam-drift 16s ease-in-out infinite" }}
        />
        <div className="absolute -left-40 top-0 h-[36rem] w-[36rem] rounded-full bg-[hsl(var(--brand-from)/0.18)] blur-[130px]" />
        <div className="absolute -right-32 top-10 h-[34rem] w-[34rem] rounded-full bg-[hsl(var(--brand-to)/0.14)] blur-[130px]" />
      </div>
      <div
        className="pointer-events-none absolute inset-0 bg-grid opacity-[0.3] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_30%,black,transparent_75%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 [background:linear-gradient(to_top,hsl(var(--background)),transparent)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-5xl">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={stagger}
          className="flex flex-col items-center text-center"
        >
          <motion.div variants={fadeUp}>
            <span className="gradient-border glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground shadow-glow">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              <span className="text-brand-gradient font-semibold">
                AI-native
              </span>
              <span className="text-border">·</span>
              Built for engineering teams
            </span>
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="mt-8 font-display text-5xl font-extrabold leading-[1.03] tracking-tight text-foreground text-balance [overflow-wrap:anywhere] sm:text-7xl lg:text-8xl"
          >
            Ship features
            <br />
            with{" "}
            <span className="text-brand-gradient animate-shimmer-text">
              confidence
            </span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-7 max-w-2xl text-lg leading-relaxed text-muted-foreground text-pretty sm:text-xl"
          >
            ShipFlow AI turns raw feature requests into production-ready code.
            Generate PRDs, break down tasks, review code with AI, and gate every
            release behind human approval — all in one flow.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-10 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row"
          >
            <Link
              href="/register"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-7 py-3.5 text-sm font-semibold text-white shadow-glow transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glow-lg sm:w-auto"
            >
              <span>Start building free</span>
              <svg
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                />
              </svg>
            </Link>
            <Link
              href="#workflow"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-7 py-3.5 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-secondary sm:w-auto"
            >
              <svg
                className="h-4 w-4 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z"
                />
              </svg>
              See how it works
            </Link>
          </motion.div>
        </motion.div>

        {/* Hero product frame */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
          className="relative mx-auto mt-16 w-full max-w-4xl"
        >
          <TiltFrame>
            <ProductFrame />
          </TiltFrame>
          <motion.div
            className="absolute -left-4 top-16 hidden lg:block"
            animate={{ y: [0, -14, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            aria-hidden="true"
          >
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-notion-lg">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-success/15 text-success">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 12.75l6 6 9-13.5"
                  />
                </svg>
              </span>
              <span className="text-xs font-medium text-foreground">
                Review passed
              </span>
            </div>
          </motion.div>
          <motion.div
            className="absolute -right-4 bottom-20 hidden lg:block"
            animate={{ y: [0, 14, 0] }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1,
            }}
            aria-hidden="true"
          >
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-notion-lg">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-primary">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                  />
                </svg>
              </span>
              <span className="text-xs font-medium text-foreground">
                PRD generated
              </span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ── Stack band (honest — real parts of the product) ──── */

const stack = [
  "GitHub",
  "Next.js",
  "Inngest",
  "Vercel AI SDK",
  "Prisma",
  "PostgreSQL",
  "Razorpay",
  "tRPC",
];

function StackBand() {
  const row = [...stack, ...stack];
  return (
    <section
      className="relative border-y border-border py-10"
      aria-label="Built on"
    >
      <p className="mb-6 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Built on the tools your team already trusts
      </p>
      <div className="mask-fade-x overflow-hidden">
        <div className="animate-marquee flex w-max items-center gap-10">
          {row.map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="whitespace-nowrap font-display text-lg font-semibold tracking-tight text-muted-foreground/70 transition-colors hover:text-foreground"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Demo video ───────────────────────────────────────── */

function DemoSection() {
  return (
    <section id="demo" className="relative overflow-hidden py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-0 bg-dot opacity-[0.35] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
        aria-hidden="true"
      />
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead
          eyebrow="Demo"
          title={
            <>
              See ShipFlow in <span className="text-brand-gradient">action</span>
            </>
          }
          description="Watch a raw feature idea become a shipped, AI-reviewed, human-approved release — start to finish."
        />
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          <div
            className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] opacity-40 blur-2xl"
            style={{
              background:
                "linear-gradient(120deg,hsl(var(--brand-from)/0.6),hsl(var(--brand-to)/0.4))",
            }}
            aria-hidden="true"
          />
          <VideoPlayerDynamic />
        </motion.div>
      </div>
    </section>
  );
}

/* ── Feature showcase ─────────────────────────────────── */

const featureIcon = (path: React.ReactNode) => (
  <svg
    className="h-6 w-6"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.7}
    stroke="currentColor"
    aria-hidden="true"
  >
    {path}
  </svg>
);

type Feature = {
  title: string;
  description: string;
  icon: React.ReactNode;
  className: string;
  visual?: React.ReactNode;
};

const features: Feature[] = [
  {
    title: "AI PRD Generation",
    description:
      "Drop a rough idea and watch ShipFlow draft a complete product requirements document — scope, user stories, edge cases, and acceptance criteria included.",
    className: "lg:col-span-2 lg:row-span-2",
    icon: featureIcon(
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zM19.5 12.75v6.75A2.25 2.25 0 0117.25 21H6.75A2.25 2.25 0 014.5 18.75V8.25A2.25 2.25 0 016.75 6H13"
      />,
    ),
    visual: (
      <div className="mt-6 space-y-2.5 rounded-xl border border-border bg-secondary/60 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-accent-foreground">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-accent text-primary">
            <svg
              className="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
              />
            </svg>
          </span>
          Generating PRD…
        </div>
        <div className="h-2 w-3/4 rounded-full bg-border" />
        <div className="h-2 w-full rounded-full bg-border" />
        <div className="h-2 w-5/6 rounded-full bg-border" />
        <div className="h-2 w-2/3 rounded-full bg-primary/40" />
      </div>
    ),
  },
  {
    title: "Smart Task Breakdown",
    description:
      "Every PRD auto-decomposes into right-sized engineering tasks on a Kanban board, complete with estimates and dependencies.",
    className: "lg:col-span-1",
    icon: featureIcon(
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25a2.25 2.25 0 01-2.25-2.25v-2.25z"
      />,
    ),
  },
  {
    title: "GitHub Integration",
    description:
      "Link repos and ShipFlow tracks branches, commits, and pull requests against the right task automatically.",
    className: "lg:col-span-1",
    icon: featureIcon(
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5"
      />,
    ),
  },
  {
    title: "AI Code Review",
    description:
      "Deep reviews that check your diff against the PRD, flag security issues, and suggest fixes — before a human ever looks.",
    className: "lg:col-span-2",
    icon: featureIcon(
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
      />,
    ),
    visual: (
      <div className="mt-6 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
          <svg
            className="h-3 w-3"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.5}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
          Checks passed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
          Suggestions
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          security · perf · style
        </span>
      </div>
    ),
  },
  {
    title: "Human Approval Gates",
    description:
      "Keep humans in the loop. Structured approvals make sure nothing ships without a final sign-off.",
    className: "lg:col-span-1",
    icon: featureIcon(
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
      />,
    ),
  },
  {
    title: "Real-time Workflows",
    description:
      "Live status across every feature. The whole team sees movement from idea to ship the moment it happens.",
    className: "lg:col-span-1",
    icon: featureIcon(
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
      />,
    ),
  },
];

function Features() {
  return (
    <section id="features" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead
          eyebrow="Platform"
          title={
            <>
              Everything you need to{" "}
              <span className="text-brand-gradient">ship</span>
            </>
          }
          description="One connected workflow from the first idea to the final deploy. No more stitching together six different tools."
        />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={stagger}
          className="mt-16 grid auto-rows-[minmax(0,1fr)] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {features.map((f) => (
            <motion.article
              key={f.title}
              variants={scaleIn}
              className={`group relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-notion transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-notion-lg ${f.className}`}
            >
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                aria-hidden="true"
              />
              <div className="relative flex h-full flex-col">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
                  {f.icon}
                </span>
                <h3 className="mt-5 font-display text-lg font-semibold text-foreground">
                  {f.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {f.description}
                </p>
                {f.visual}
              </div>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ── Workflow pipeline ────────────────────────────────── */

function WorkflowPipeline() {
  const steps = [
    {
      n: 1,
      label: "Feature Request",
      desc: "Drop a rough idea in plain language",
      color: "text-violet-400",
      dot: "bg-violet-400",
    },
    {
      n: 2,
      label: "AI PRD",
      desc: "Full requirements drafted instantly",
      color: "text-sky-400",
      dot: "bg-sky-400",
    },
    {
      n: 3,
      label: "Tasks",
      desc: "Auto-split into a Kanban board",
      color: "text-amber-400",
      dot: "bg-amber-400",
    },
    {
      n: 4,
      label: "Code",
      desc: "Build with GitHub linked",
      color: "text-emerald-400",
      dot: "bg-emerald-400",
    },
    {
      n: 5,
      label: "AI Review",
      desc: "Diff checked against the original spec",
      color: "text-cyan-400",
      dot: "bg-cyan-400",
    },
    {
      n: 6,
      label: "Ship",
      desc: "Human approves, then deploy",
      color: "text-primary",
      dot: "bg-primary",
    },
  ];

  return (
    <section
      id="workflow"
      className="noise relative overflow-hidden py-24 sm:py-32"
    >
      <div
        className="pointer-events-none absolute left-1/3 top-1/2 h-[30rem] w-[30rem] -translate-y-1/2 rounded-full bg-primary/[0.08] blur-[100px]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1400px] px-6">
        <div className="mb-16 flex flex-col items-center text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Workflow
          </span>
          <h2 className="font-display text-4xl font-bold tracking-tight text-foreground text-balance sm:text-5xl">
            From idea to production,{" "}
            <span className="text-brand-gradient">automated</span>
          </h2>
          <p className="mt-4 max-w-xl text-base text-muted-foreground text-pretty">
            Six stages, fully orchestrated. AI handles the busywork at every step
            while you stay in control of what ships.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease: EASE }}
          className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.4fr_1fr]"
        >
          <div className="relative">
            <div
              className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] opacity-40 blur-3xl"
              style={{
                background:
                  "linear-gradient(120deg,hsl(var(--brand-from)/0.5),hsl(var(--brand-to)/0.3))",
              }}
              aria-hidden="true"
            />
            <WorkflowPlayerDynamic />
          </div>

          <div className="flex flex-col gap-4">
            {steps.map((step, i) => (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.07, ease: EASE }}
                className="flex items-start gap-4 rounded-xl border border-border bg-card/60 px-5 py-4 backdrop-blur-sm transition-colors hover:border-primary/30 hover:bg-card"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white ${step.dot}`}
                >
                  {step.n}
                </span>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold ${step.color}`}>
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {step.desc}
                  </p>
                </div>
                <svg
                  className="ml-auto mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/40"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 18l6-6-6-6"
                  />
                </svg>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ── Principles band (honest — replaces invented stats) ─ */

const principles = [
  {
    title: "AI accelerates",
    desc: "PRDs, tasks, and code reviews are drafted in minutes — not meetings. Your team starts from a working draft every time.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
      />
    ),
  },
  {
    title: "Humans decide",
    desc: "Every release waits behind an explicit approval gate. Nothing ships until a reviewer signs off — AI never has the last word.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"
      />
    ),
  },
  {
    title: "One connected flow",
    desc: "Idea, PRD, tasks, pull requests, review, and ship — all linked. No copy-pasting between six tools that never agree.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244"
      />
    ),
  },
];

function PrinciplesBand() {
  return (
    <section className="relative py-12 sm:py-20" aria-label="How ShipFlow works">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={stagger}
          className="noise relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-12 shadow-notion sm:px-10"
        >
          <div
            className="bg-hero-beam pointer-events-none absolute inset-x-0 top-[-6rem] h-[18rem] opacity-60"
            aria-hidden="true"
          />
          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3">
            {principles.map((p) => (
              <motion.div key={p.title} variants={fadeUp} className="flex flex-col">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    {p.icon}
                  </svg>
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {p.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ── Pricing ──────────────────────────────────────────── */

const freeFeatures = [
  "10 AI reviews / month",
  "2 connected repositories",
  "PRD generation",
  "Kanban task board",
  "Community support",
];
const proFeatures = [
  "Unlimited AI reviews",
  "20 connected repositories",
  "Advanced security scanning",
  "Approval workflows & roles",
  "Real-time team collaboration",
  "Priority support",
];
const enterpriseFeatures = [
  "Everything in Pro",
  "SSO & audit logging",
  "Dedicated support",
  "Custom usage limits",
];

function Check() {
  return (
    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
      <svg
        className="h-3.5 w-3.5"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={2.5}
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4.5 12.75l6 6 9-13.5"
        />
      </svg>
    </span>
  );
}

function Pricing() {
  return (
    <section id="pricing" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHead
          eyebrow="Pricing"
          title={
            <>
              Start free,{" "}
              <span className="text-brand-gradient">scale as you grow</span>
            </>
          }
          description="No credit card to begin. Upgrade the moment your team needs more horsepower."
        />
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={viewport}
          variants={stagger}
          className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-3"
        >
          {/* Free */}
          <motion.div
            variants={scaleIn}
            className="flex flex-col rounded-3xl border border-border bg-card p-8 shadow-notion transition-all duration-300 hover:-translate-y-1 hover:border-primary/30"
          >
            <h3 className="font-display text-lg font-semibold text-foreground">
              Free
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              For individuals and side projects
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-5xl font-bold text-foreground">
                ₹0
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <ul className="mt-8 flex-1 space-y-3.5" role="list">
              {freeFeatures.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-3 text-sm text-foreground/90"
                >
                  <Check />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/register"
              className="mt-8 block rounded-lg border border-border bg-card py-3 text-center text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-secondary"
            >
              Get started free
            </Link>
          </motion.div>

          {/* Pro — highlighted */}
          <motion.div
            variants={scaleIn}
            className="relative flex flex-col rounded-3xl border border-primary/40 bg-card p-8 shadow-glow ring-1 ring-primary/20 transition-all duration-300 hover:-translate-y-1 lg:-mt-4 lg:mb-4"
          >
            <div className="absolute -top-3 right-6 rounded-full bg-brand-gradient px-3 py-1 text-xs font-bold text-white shadow-glow">
              Most popular
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground">
              Pro
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              For teams shipping at scale
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-5xl font-bold text-foreground">
                ₹4,999
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </div>
            <ul className="mt-8 flex-1 space-y-3.5" role="list">
              {proFeatures.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-3 text-sm text-foreground/90"
                >
                  <Check />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/register"
              className="mt-8 block rounded-lg bg-brand-gradient py-3 text-center text-sm font-semibold text-white shadow-glow transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glow-lg"
            >
              Start free trial
            </Link>
          </motion.div>

          {/* Enterprise */}
          <motion.div
            variants={scaleIn}
            className="flex flex-col rounded-3xl border border-border bg-card p-8 shadow-notion transition-all duration-300 hover:-translate-y-1 hover:border-primary/30"
          >
            <h3 className="font-display text-lg font-semibold text-foreground">
              Enterprise
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              For organizations with scale & compliance needs
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-foreground">
                Let&apos;s talk
              </span>
            </div>
            <ul className="mt-8 flex-1 space-y-3.5" role="list">
              {enterpriseFeatures.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-3 text-sm text-foreground/90"
                >
                  <Check />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              href="/register"
              className="mt-8 block rounded-lg border border-border bg-card py-3 text-center text-sm font-semibold text-foreground transition-colors duration-200 hover:bg-secondary"
            >
              Contact us
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ── FAQ ──────────────────────────────────────────────── */

const faqs = [
  {
    q: "What does ShipFlow AI actually do?",
    a: "It runs the whole delivery lifecycle in one place — turning a raw feature request into a structured PRD, breaking it into engineering tasks, tracking the pull requests, running an AI code review against the requirements, and gating the release behind a human approval before it ships.",
  },
  {
    q: "Does AI ship code on its own?",
    a: "No. AI accelerates the work, but every release waits behind an explicit human approval gate. A reviewer always has the final say before anything is marked shipped.",
  },
  {
    q: "Which tools does it integrate with?",
    a: "ShipFlow connects to GitHub for repositories and pull requests, and is built on Next.js, Inngest, Prisma, and the Vercel AI SDK. You connect a repo with OAuth — no tokens are ever handled on the client.",
  },
  {
    q: "Is there a free plan?",
    a: "Yes. The Free plan includes AI reviews, PRD generation, the Kanban board, and connected repositories — no credit card required. Upgrade to Pro when your team needs higher limits.",
  },
  {
    q: "How does the AI code review work?",
    a: "When a pull request is opened, the QA agent reviews the diff against your PRD, acceptance criteria, security, and performance. It posts inline and summary comments on the PR and categorizes issues as blocking or non-blocking.",
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="border-b border-border">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 py-5 text-left transition-colors hover:text-primary"
      >
        <span className="font-display text-base font-semibold text-foreground">
          {q}
        </span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-transform duration-300 ${
            open ? "rotate-45 border-primary/40 text-primary" : ""
          }`}
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <p className="pb-5 pr-10 text-sm leading-relaxed text-muted-foreground">
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Faq() {
  return (
    <section id="faq" className="relative py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHead
          eyebrow="FAQ"
          align="left"
          title={
            <>
              Questions &amp;{" "}
              <span className="text-brand-gradient">answers</span>
            </>
          }
          description="Everything you need to know before you start. Still curious? Reach out any time."
        />
        <div className="mt-2">
          {faqs.map((item) => (
            <FaqItem key={item.q} {...item} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Final CTA ────────────────────────────────────────── */

function FinalCTA() {
  return (
    <section className="relative px-6 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl">
        <div className="noise relative overflow-hidden rounded-[2rem] border border-border bg-card px-6 py-20 text-center shadow-glow sm:px-12">
          <div
            className="bg-hero-beam pointer-events-none absolute inset-0 opacity-80"
            style={{ animation: "beam-drift 16s ease-in-out infinite" }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-dot opacity-[0.3] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"
            aria-hidden="true"
          />
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={viewport}
            variants={stagger}
            className="relative flex flex-col items-center"
          >
            <motion.h2
              variants={fadeUp}
              className="font-display text-4xl font-extrabold tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl"
            >
              Ready to ship with{" "}
              <span className="text-brand-gradient animate-shimmer-text">
                confidence
              </span>
              ?
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="mt-6 max-w-xl text-lg text-muted-foreground text-pretty"
            >
              Go from idea to shipped feature — faster, cleaner, and with zero
              missed requirements.
            </motion.p>
            <motion.div
              variants={fadeUp}
              className="mt-10 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row"
            >
              <Link
                href="/register"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-8 py-4 text-base font-semibold text-white shadow-glow transition-all duration-200 hover:-translate-y-0.5 hover:shadow-glow-lg sm:w-auto"
              >
                Start building free
                <svg
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2}
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                  />
                </svg>
              </Link>
              <p className="text-sm text-muted-foreground">
                No credit card required · Free forever plan
              </p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <>
      <Hero />
      <StackBand />
      <DemoSection />
      <Features />
      <WorkflowPipeline />
      <PrinciplesBand />
      <Pricing />
      <Faq />
      <FinalCTA />
    </>
  );
}
