"use client";

import React from "react";

interface StepItem {
  number: string;
  title: string;
  description: string;
}

const steps: StepItem[] = [
  {
    number: "01",
    title: "Add your syllabus",
    description:
      "Create subjects, break them into chapters, and list the actual topics you need to cover.",
  },
  {
    number: "02",
    title: "Mark what’s done",
    description:
      "Check off topics as you finish studying them so your records reflect real progress instead of guesses.",
  },
  {
    number: "03",
    title: "Check your ratio",
    description:
      "See how much of the full syllabus is completed versus what still needs your time.",
  },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function smoothScrollToHash(
  e: React.MouseEvent<HTMLAnchorElement>,
  href: string
) {
  if (!href.startsWith("#")) return;
  e.preventDefault();

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (href === "#") {
    if (prefersReducedMotion) {
      window.scrollTo(0, 0);
      return;
    }

    const startY = window.scrollY;
    const duration = 800;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      window.scrollTo(0, startY * (1 - easeInOutCubic(progress)));
      if (progress < 1) requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
    return;
  }

  const targetId = href.slice(1);
  const targetEl = document.getElementById(targetId);
  if (!targetEl) return;

  const headerOffset = 32;
  const targetY =
    targetEl.getBoundingClientRect().top + window.scrollY - headerOffset;

  window.history.pushState(null, "", href);

  if (prefersReducedMotion) {
    window.scrollTo(0, targetY);
    return;
  }

  const startY = window.scrollY;
  const distance = targetY - startY;
  const duration = 850;
  let startTime: number | null = null;

  const animateScroll = (currentTime: number) => {
    if (startTime === null) startTime = currentTime;
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutCubic(progress);

    window.scrollTo(0, startY + distance * eased);

    if (progress < 1) {
      requestAnimationFrame(animateScroll);
    }
  };

  requestAnimationFrame(animateScroll);
}

export default function SyllabusOSLanding() {
  return (
    <div
      className="min-h-screen scroll-smooth bg-[#FAF9F6] text-[17px] text-[#1A1A1A] antialiased selection:bg-[#486851]/15 selection:text-[#1A1A1A]"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Minimal Header */}
      <header className="border-b border-[#E6E3DB]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <a
              href="#"
              onClick={(e) => smoothScrollToHash(e, "#")}
              className="text-[17px] font-semibold tracking-tight text-[#111815]"
            >
              SyllabusOS
            </a>

            <nav
              aria-label="Primary"
              className="hidden items-center gap-7 text-[15px] text-[#5C615E] sm:flex"
            >
              <a
                href="#why"
                onClick={(e) => smoothScrollToHash(e, "#why")}
                className="transition-colors duration-200 hover:text-[#111815]"
              >
                Why
              </a>
              <a
                href="#how-it-works"
                onClick={(e) => smoothScrollToHash(e, "#how-it-works")}
                className="transition-colors duration-200 hover:text-[#111815]"
              >
                How it works
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="rounded-md px-3.5 py-2 text-[15px] font-medium text-[#111815] transition-colors duration-200 hover:bg-[#F2EFE8]"
            >
              Login
            </a>
            <a
              href="/signup"
              className="rounded-md bg-[#486851] px-4 py-2 text-[15px] font-medium text-[#FAF9F6] transition-colors duration-200 hover:bg-[#3B5642]"
            >
              Signup
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6">
        {/* Hero Section */}
        <section className="py-24 sm:py-28">
          <p className="mb-4 text-[13px] font-medium uppercase tracking-[0.14em] text-[#486851]">
            Fun Project · Next.js
          </p>

          <h1 className="max-w-2xl text-[42px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#111815] sm:text-[54px]">
            Know exactly how much of your syllabus you’ve actually covered.
          </h1>

          <p className="mt-6 max-w-xl text-[19px] leading-relaxed text-[#525754]">
            A quiet, straightforward study tracker built to count what’s done
            against the full syllabus—without dashboards, streaks, or SaaS
            fluff.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-5">
            <a
              href="#how-it-works"
              onClick={(e) => smoothScrollToHash(e, "#how-it-works")}
              className="inline-flex items-center justify-center rounded-md bg-[#486851] px-5 py-3 text-[15px] font-medium text-[#FAF9F6] transition-colors duration-200 hover:bg-[#3B5642]"
            >
              See how it works
            </a>
            <a
              href="#why"
              onClick={(e) => smoothScrollToHash(e, "#why")}
              className="text-[15px] font-medium text-[#525754] transition-colors duration-200 hover:text-[#111815]"
            >
              Why I made it
            </a>
          </div>
        </section>

        <hr className="border-[#E6E3DB]" />

        {/* Why I Made This Section */}
        <section id="why" className="scroll-mt-10 py-20 sm:py-24">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-[#486851]">
                Why I made this
              </p>
              <h2 className="mt-2 text-[26px] font-semibold leading-snug tracking-[-0.02em] text-[#111815]">
                Just a fun project to track real ground covered.
              </h2>
            </div>

            <div className="space-y-5 text-[18px] leading-[1.75] text-[#4A4F4C] md:col-span-8">
              <p>
                SyllabusOS isn’t a startup or a SaaS product—it’s a personal
                fun project built in Next.js to answer one simple question:
                out of everything on my syllabus, what have I genuinely finished?
              </p>
              <p>
                Most study apps turn studying into a game with flashy cards,
                gamified points, and endless settings. I wanted something calm
                and honest: break a subject into chapters and topics, check off
                what’s completed, and see the real ratio of done versus
                remaining.
              </p>
            </div>
          </div>
        </section>

        <hr className="border-[#E6E3DB]" />

        {/* How It Works Section */}
        <section id="how-it-works" className="scroll-mt-10 py-20 sm:py-24">
          <div className="max-w-xl">
            <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-[#486851]">
              How it works
            </p>
            <h2 className="mt-2 text-[28px] font-semibold tracking-[-0.02em] text-[#111815] sm:text-[34px]">
              Three simple steps from list to completion.
            </h2>
          </div>

          <div className="mt-12 grid gap-8 border-t border-[#E6E3DB] pt-10 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number}>
                <span className="text-[13px] font-medium tracking-[0.12em] text-[#486851]">
                  {step.number}
                </span>
                <h3 className="mt-2 text-[18px] font-semibold text-[#111815]">
                  {step.title}
                </h3>
                <p className="mt-2 text-[16px] leading-relaxed text-[#525754]">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E6E3DB]">
        <div className="mx-auto flex max-w-4xl flex-col items-start justify-between gap-4 px-6 py-8 text-[15px] text-[#6E6D68] sm:flex-row sm:items-center">
          <span>SyllabusOS · Personal Next.js project</span>
          <div className="flex items-center gap-6">
            <a
              href="#why"
              onClick={(e) => smoothScrollToHash(e, "#why")}
              className="transition-colors duration-200 hover:text-[#111815]"
            >
              Why
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => smoothScrollToHash(e, "#how-it-works")}
              className="transition-colors duration-200 hover:text-[#111815]"
            >
              How it works
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}


