import Link from "next/link";

function ArrowRightIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

export default function WelcomePage() {
  return (
    <main
      className="relative flex min-h-dvh w-full flex-col justify-between overflow-hidden bg-[#FAF9F6] text-[#111815]"
      style={{
        fontFamily:
          '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Top topographic sage wave header */}
      <div className="relative h-[56dvh] min-h-[340px] w-full overflow-hidden bg-[#486851]">
        <svg
          viewBox="0 0 600 500"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="h-full w-full opacity-35"
        >
          <g fill="none" stroke="#DCE8DF" strokeWidth="1.5">
            <path d="M-40 60 C 90 10, 170 130, 310 80 C 440 35, 530 120, 650 70" />
            <path d="M-40 120 C 110 80, 190 190, 330 145 C 460 105, 540 185, 650 135" />
            <path d="M-40 190 C 120 155, 220 260, 360 215 C 480 175, 550 250, 650 205" />
            <path d="M-40 265 C 130 230, 230 330, 390 285 C 495 255, 560 315, 650 280" />
            <ellipse cx="145" cy="150" rx="95" ry="52" transform="rotate(-12 145 150)" />
            <ellipse cx="145" cy="150" rx="58" ry="29" transform="rotate(-12 145 150)" />
            <ellipse cx="455" cy="215" rx="110" ry="62" transform="rotate(14 455 215)" />
            <ellipse cx="455" cy="215" rx="66" ry="34" transform="rotate(14 455 215)" />
          </g>
        </svg>

        {/* Subtle app mark in safe area */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center px-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
          <span className="text-[14px] font-semibold uppercase tracking-[0.22em] text-[#FAF9F6]/90">
            SyllabusOS
          </span>
        </div>

        {/* Curved bottom mask blending into #FAF9F6 */}
        <svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-px left-0 h-28 w-full sm:h-36"
        >
          <path
            d="M0,48 C260,175 520,170 760,92 C1010,12 1240,15 1440,86 L1440,185 L0,185 Z"
            fill="#FAF9F6"
          />
        </svg>
      </div>

      {/* Bottom editorial welcome & Continue CTA */}
      <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-6 pt-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div>
          <h1 className="text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#111815]">
            Welcome
          </h1>
          <p className="mt-3 max-w-xs text-[17px] leading-relaxed text-[#525754]">
            Your calm syllabus workspace to track topics, deadlines, and study
            progress.
          </p>
        </div>

        <div className="mt-10 flex items-center justify-end">
          <Link
            href="/login"
            aria-label="Continue to login"
            className="group inline-flex items-center gap-3.5 py-2 text-[17px] font-semibold text-[#111815] transition-colors hover:text-[#486851]"
          >
            <span>Continue</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#486851] text-[#FAF9F6] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:bg-[#3B5642] group-active:scale-95">
              <ArrowRightIcon className="h-5 w-5" />
            </span>
          </Link>
        </div>
      </section>
    </main>
  );
}