
















// "use client";

// import Link from "next/link";
// import {
//   Activity,
//   ArrowRight,
//   BellRing,
//   CheckCircle2,
//   Cpu,
//   HardDrive,
//   MemoryStick,
//   Server,
//   ShieldCheck,
//   Timer,
// } from "lucide-react";

// const features = [
//   {
//     icon: Cpu,
//     title: "CPU monitoring",
//     description:
//       "Track processor utilization and identify unusual resource consumption.",
//   },
//   {
//     icon: MemoryStick,
//     title: "Memory usage",
//     description:
//       "Understand RAM utilization and spot memory pressure before it becomes a problem.",
//   },
//   {
//     icon: HardDrive,
//     title: "Disk monitoring",
//     description:
//       "Keep an eye on disk utilization and avoid running out of storage.",
//   },
//   {
//     icon: Activity,
//     title: "Server health",
//     description:
//       "See whether your Linux servers are online or offline from one dashboard.",
//   },
//   {
//     icon: Timer,
//     title: "Uptime and history",
//     description:
//       "Review uptime and historical metrics to understand server performance.",
//   },
//   {
//     icon: BellRing,
//     title: "Health alerts",
//     description:
//       "Identify important health issues through configurable monitoring alerts.",
//   },
// ];

// const steps = [
//   {
//     number: "01",
//     title: "Create your account",
//     description: "Sign up to get your own private monitoring workspace.",
//   },
//   {
//     number: "02",
//     title: "Enroll a Linux server",
//     description: "Generate an enrollment token and configure your monitoring agent.",
//   },
//   {
//     number: "03",
//     title: "Monitor your servers",
//     description: "View resource usage, uptime, services, and server status.",
//   },
// ];

// export default function HomePage() {
//   return (
//     <div className="-mt-8">
//       {/* Hero */}
//       <section className="relative isolate overflow-hidden rounded-b-3xl border-b border-[var(--border)]">
//         <div
//           aria-hidden="true"
//           className="pointer-events-none absolute inset-0 -z-10"
//           style={{
//             background:
//               "radial-gradient(ellipse at 50% 0%, var(--accent-subtle), transparent 65%)",
//           }}
//         />

//         <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 sm:py-28 lg:grid-cols-2 lg:gap-16">
//           <div>
//             <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
//               <span className="h-2 w-2 rounded-full bg-[var(--green)]" />
//               Linux infrastructure monitoring
//             </div>

//             <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
//               Know what&apos;s happening inside your{" "}
//               <span className="text-[var(--accent)]">servers.</span>
//             </h1>

//             <p className="mt-6 max-w-xl text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
//               Monitor CPU, memory, disk usage, uptime, and services from one
//               dashboard. Get the visibility you need to keep your Linux
//               infrastructure healthy.
//             </p>

//             <div className="mt-8 flex flex-col gap-3 sm:flex-row">
//               <Link
//                 href="/register"
//                 className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
//               >
//                 Get started
//                 <ArrowRight size={16} />
//               </Link>

//               <Link
//                 href="/login"
//                 className="inline-flex items-center justify-center rounded-lg border border-[var(--border)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-2)]"
//               >
//                 Sign in
//               </Link>
//             </div>

//             <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--text-secondary)]">
//               <span className="flex items-center gap-2">
//                 <CheckCircle2 size={15} className="text-[var(--green)]" />
//                 Personal server dashboard
//               </span>
//               <span className="flex items-center gap-2">
//                 <CheckCircle2 size={15} className="text-[var(--green)]" />
//                 Historical metrics
//               </span>
//             </div>
//           </div>

//           {/* Illustrative dashboard preview — no fake live readings */}
//           <div className="relative">
//             <div className="absolute -inset-4 -z-10 rounded-3xl bg-[var(--accent)] opacity-[0.07] blur-2xl" />

//             <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
//               <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
//                 <div className="flex items-center gap-3">
//                   <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent)]">
//                     <Server size={19} />
//                   </div>
//                   <div>
//                     <p className="text-sm font-semibold text-[var(--text-primary)]">
//                       Infrastructure overview
//                     </p>
//                     <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
//                       Dashboard preview
//                     </p>
//                   </div>
//                 </div>

//                 <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
//                   Preview
//                 </span>
//               </div>

//               <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
//                 {[
//                   { label: "CPU utilization", icon: Cpu },
//                   { label: "Memory usage", icon: MemoryStick },
//                   { label: "Disk utilization", icon: HardDrive },
//                   { label: "Server uptime", icon: Timer },
//                 ].map(({ label, icon: Icon }) => (
//                   <div
//                     key={label}
//                     className="rounded-xl border border-[var(--border)] p-4"
//                   >
//                     <Icon size={18} className="text-[var(--accent)]" />
//                     <p className="mt-4 text-sm font-medium text-[var(--text-primary)]">
//                       {label}
//                     </p>
//                     <p className="mt-1 text-xs text-[var(--text-secondary)]">
//                       Available in your dashboard
//                     </p>
//                     <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
//                       <div className="h-full w-2/5 rounded-full bg-[var(--accent)] opacity-60" />
//                     </div>
//                   </div>
//                 ))}
//               </div>

//               <div className="mx-4 mb-4 flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 sm:mx-5 sm:mb-5">
//                 <ShieldCheck
//                   size={20}
//                   className="mt-0.5 shrink-0 text-[var(--accent)]"
//                 />
//                 <div>
//                   <p className="text-sm font-medium text-[var(--text-primary)]">
//                     Your infrastructure, in one place
//                   </p>
//                   <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">
//                     Enroll your server to start collecting actual metrics and
//                     monitoring its health.
//                   </p>
//                 </div>
//               </div>
//             </div>
//             <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
//               Illustrative preview, not live server data.
//             </p>
//           </div>
//         </div>
//       </section>

//       {/* Features */}
//       <section id="features" className="scroll-mt-24 px-6 py-20 sm:py-24">
//         <div className="mx-auto max-w-7xl">
//           <div className="max-w-2xl">
//             <p className="text-sm font-semibold uppercase tracking-widest text-[var(--accent)]">
//               What you can monitor
//             </p>
//             <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
//               The essential health signals, all in one place.
//             </h2>
//             <p className="mt-4 leading-7 text-[var(--text-secondary)]">
//               Understand server health without having to check every machine
//               individually.
//             </p>
//           </div>

//           <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//             {features.map(({ icon: Icon, title, description }) => (
//               <article
//                 key={title}
//                 className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 transition hover:-translate-y-1 hover:border-[var(--accent)]"
//               >
//                 <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent)]">
//                   <Icon size={21} />
//                 </div>
//                 <h3 className="mt-5 text-base font-semibold text-[var(--text-primary)]">
//                   {title}
//                 </h3>
//                 <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
//                   {description}
//                 </p>
//               </article>
//             ))}
//           </div>
//         </div>
//       </section>

//       {/* How it works */}
//       <section
//         id="how-it-works"
//         className="scroll-mt-24 border-y border-[var(--border)] bg-[var(--surface)] px-6 py-20 sm:py-24"
//       >
//         <div className="mx-auto max-w-7xl">
//           <div className="mx-auto max-w-2xl text-center">
//             <p className="text-sm font-semibold uppercase tracking-widest text-[var(--accent)]">
//               Getting started
//             </p>
//             <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
//               From a Linux server to a clear overview.
//             </h2>
//           </div>

//           <div className="mt-12 grid gap-8 md:grid-cols-3">
//             {steps.map((step) => (
//               <article key={step.number} className="relative">
//                 <p className="text-sm font-bold tracking-widest text-[var(--accent)]">
//                   STEP {step.number}
//                 </p>
//                 <h3 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
//                   {step.title}
//                 </h3>
//                 <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">
//                   {step.description}
//                 </p>
//               </article>
//             ))}
//           </div>

//           <div className="mt-12 text-center">
//             <Link
//               href="/register"
//               className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
//             >
//               Create your account
//               <ArrowRight size={16} />
//             </Link>
//           </div>
//         </div>
//       </section>

//       {/* Final CTA */}
//       <section className="px-6 py-20 sm:py-24">
//         <div className="mx-auto max-w-4xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center sm:px-12">
//           <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-subtle)] text-[var(--accent)]">
//             <Activity size={24} />
//           </div>
//           <h2 className="mt-5 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
//             Get a clearer picture of your server health.
//           </h2>
//           <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[var(--text-secondary)]">
//             Create your account, enroll a Linux server, and bring its health
//             metrics into one place.
//           </p>
//           <Link
//             href="/register"
//             className="mt-7 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
//           >
//             Get started
//             <ArrowRight size={16} />
//           </Link>
//         </div>
//       </section>

//       {/* Footer */}
//       <footer className="border-t border-[var(--border)] px-6 py-8">
//         <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
//           <Link
//             href="/"
//             className="flex items-center gap-2 font-semibold text-[var(--text-primary)]"
//           >
//             <Activity size={17} className="text-[var(--accent)]" />
//             SystemHealth
//           </Link>
//           <p>Monitor your infrastructure with clarity.</p>
//           <div className="flex gap-5">
//             <Link href="/login" className="transition hover:text-[var(--text-primary)]">
//               Login
//             </Link>
//             <Link href="/register" className="transition hover:text-[var(--text-primary)]">
//               Register
//             </Link>
//           </div>
//         </div>
//       </footer>
//     </div>
//   );
// }





"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BellRing,
  Cpu,
  HardDrive,
  MemoryStick,
  Server,
  Timer,
} from "lucide-react";

/* Each vital gets a plain description plus a short aside, like notes in a margin. */
const vitals = [
  {
    icon: Cpu,
    title: "CPU",
    description:
      "Track processor utilization and spot unusual resource consumption.",
    aside: "the runaway process, caught",
  },
  {
    icon: MemoryStick,
    title: "Memory",
    description:
      "See how much RAM is in use and notice pressure before it becomes a problem.",
    aside: "before everything slows to a crawl",
  },
  {
    icon: HardDrive,
    title: "Disk",
    description:
      "Keep an eye on disk utilization so you never run out of storage unexpectedly.",
    aside: "before the full-disk surprise",
  },
  {
    icon: Server,
    title: "Online or offline",
    description:
      "See which of your Linux servers are up and which are down, from one dashboard.",
    aside: "answered in one glance",
  },
  {
    icon: Timer,
    title: "Uptime and history",
    description:
      "Review uptime and past metrics to understand how a server has really been doing.",
    aside: "what happened last Tuesday?",
  },
  {
    icon: BellRing,
    title: "Alerts",
    description:
      "Get told about important health issues through configurable monitoring alerts.",
    aside: "you decide what counts as bad",
  },
];

const steps = [
  {
    number: "1",
    title: "Make an account",
    description: "Sign up and get your own private monitoring workspace.",
  },
  {
    number: "2",
    title: "Enroll a Linux server",
    description:
      "Generate an enrollment token and configure the monitoring agent with it.",
  },
  {
    number: "3",
    title: "Watch it report in",
    description: "View resource usage, uptime, services, and server status.",
  },
];

const sampleRows = [
  { label: "CPU", fill: "34%" },
  { label: "Memory", fill: "61%" },
  { label: "Disk", fill: "47%" },
];

/* A heartbeat line. pathLength=1 lets one dash animation work at any width. */
const PULSE_PATH =
  "M0 60 H260 l14 0 l14 -34 l22 70 l18 -52 l12 16 H640 l14 0 l14 -34 l22 70 l18 -52 l12 16 H1200";

export default function HomePage() {
  return (
    <div className="-mt-8">
      <style>{`
        @keyframes pulse-draw {
          from { stroke-dashoffset: 1; }
          to { stroke-dashoffset: 0; }
        }
        .pulse-line {
          stroke-dasharray: 1;
          animation: pulse-draw 2.6s cubic-bezier(0.3, 0.6, 0.3, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .pulse-line { animation: none; stroke-dasharray: none; }
        }
      `}</style>

      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-[var(--border)]">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-36 pt-16 sm:pt-24 lg:grid-cols-[1.2fr_0.8fr] lg:gap-10">
          <div>
            <h1 className="max-w-3xl text-5xl font-extrabold leading-[0.98] tracking-tighter text-[var(--text-primary)] sm:text-6xl lg:text-7xl">
              Your servers have a pulse. Go check it.
            </h1>

            <p className="mt-7 max-w-lg text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
              SystemHealth watches CPU, memory, disk, and uptime on your Linux
              machines, and keeps the history so you can see what changed and
              when.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                Create an account
                <ArrowRight size={16} />
              </Link>
              <Link
                href="/login"
                className="px-3 py-3 text-sm font-semibold text-[var(--text-primary)] underline decoration-[var(--border)] decoration-2 underline-offset-8 transition hover:decoration-[var(--accent)]"
              >
                I already have one
              </Link>
            </div>

            <p className="mt-6 font-serif text-sm italic text-[var(--text-muted)]">
              Your own private dashboard, with history kept for you.
            </p>
          </div>

          {/* Clipboard-style checkup sheet */}
          <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:ml-auto">
            <div className="rotate-[1.8deg] rounded-md border border-[var(--border)] bg-[var(--surface)] px-6 pb-6 pt-9 shadow-xl">
              {/* the clip */}
              <div className="absolute left-1/2 top-0 h-5 w-24 -translate-x-1/2 -translate-y-2 rounded-b-md rounded-t-sm border border-[var(--border)] bg-[var(--surface-2)]" />

              <p className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                Server checkup
              </p>
              <div className="mt-3 flex items-baseline gap-2 text-sm text-[var(--text-secondary)]">
                <span>Host:</span>
                <span className="flex-1 border-b border-dashed border-[var(--border)]" />
              </div>

              <ul className="mt-6 space-y-5">
                {sampleRows.map((row) => (
                  <li key={row.label}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium text-[var(--text-primary)]">
                        {row.label}
                      </span>
                      <span className="font-serif text-xs italic text-[var(--text-muted)]">
                        sample
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-sm bg-[var(--surface-2)]">
                      <div
                        className="h-full rounded-sm bg-[var(--accent)]"
                        style={{ width: row.fill }}
                      />
                    </div>
                  </li>
                ))}
                <li className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-[var(--text-primary)]">
                    Uptime
                  </span>
                  <span className="font-serif text-xs italic text-[var(--text-muted)]">
                    waiting for your first server
                  </span>
                </li>
              </ul>
            </div>

            {/* stamp */}
            <div className="absolute -right-2 -top-5 -rotate-6 rounded-sm border-2 border-dashed border-[var(--accent)] bg-[var(--background,transparent)] px-3 py-1 text-sm font-bold text-[var(--accent)] sm:-right-5">
              sample data
            </div>

            <p className="mt-6 text-center font-serif text-sm italic text-[var(--text-muted)]">
              Not live. Yours fills in once you enroll a server.
            </p>
          </div>
        </div>

        {/* The one moment of motion: the pulse draws itself once on load */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 w-full"
        >
          <path
            className="pulse-line"
            pathLength={1}
            d={PULSE_PATH}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </section>

      {/* What gets checked */}
      <section id="features" className="scroll-mt-24 px-6 py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="max-w-md text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Six things worth checking before they turn into an incident.
            </h2>
            <p className="mt-5 max-w-sm leading-7 text-[var(--text-secondary)]">
              Understand server health without logging into every machine one
              by one.
            </p>
          </div>

          <ul className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {vitals.map(({ icon: Icon, title, description, aside }) => (
              <li
                key={title}
                className="grid gap-x-6 gap-y-2 py-7 sm:grid-cols-[auto_1fr_auto] sm:items-start"
              >
                <Icon
                  size={22}
                  strokeWidth={1.75}
                  className="mt-1 text-[var(--accent)]"
                />
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                    {title}
                  </h3>
                  <p className="mt-1.5 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
                    {description}
                  </p>
                </div>
                <p className="font-serif text-sm italic text-[var(--text-muted)] sm:max-w-[10rem] sm:pt-1.5 sm:text-right">
                  {aside}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="scroll-mt-24 border-y border-[var(--border)] bg-[var(--surface)] px-6 py-24 sm:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <h2 className="max-w-xl text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-4xl">
            From a bare Linux server to a clear overview in three steps.
          </h2>

          <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
            {steps.map((step, i) => (
              <li
                key={step.number}
                className={
                  i === 1 ? "md:mt-12" : i === 2 ? "md:mt-24" : ""
                }
              >
                <p
                  aria-hidden="true"
                  className="font-serif text-8xl italic leading-none text-[var(--accent)]"
                >
                  {step.number}
                </p>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {step.title}
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-[var(--text-secondary)]">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-16 md:mt-6">
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Create an account
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA: a flat line that finally gets its blip */}
      <section className="relative isolate overflow-hidden px-6 py-28 sm:py-36">
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-24 w-full -translate-y-1/2 opacity-20"
        >
          <path
            d="M0 60 H820 l14 0 l14 -34 l22 70 l18 -52 l12 16 H1200"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="mx-auto max-w-7xl">
          <h2 className="max-w-2xl text-4xl font-extrabold leading-[1.02] tracking-tighter text-[var(--text-primary)] sm:text-5xl">
            Enroll one server. See what it&apos;s been up to.
          </h2>
          <p className="mt-5 max-w-md leading-7 text-[var(--text-secondary)]">
            Create your account, enroll a Linux server, and bring its health
            metrics into one place.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Create an account
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-[var(--text-primary)]"
          >
            <Activity size={17} className="text-[var(--accent)]" />
            SystemHealth
          </Link>
          <p className="font-serif italic">
            Monitor your infrastructure with clarity.
          </p>
          <div className="flex gap-5">
            <Link
              href="/login"
              className="transition hover:text-[var(--text-primary)]"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="transition hover:text-[var(--text-primary)]"
            >
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
