import { Link } from 'react-router-dom';
import HeroMockup from './HeroMockup.jsx';

const container = 'mx-auto w-full max-w-[1200px] px-6';

const primaryButton =
  'inline-flex items-center justify-center rounded-lg bg-linear-to-b from-indigo-500 to-indigo-600 font-medium text-white shadow-sm hover:from-indigo-600 hover:to-indigo-700';

const FEATURES = [
  {
    title: 'Answers from your sources only',
    description:
      'Every answer is drawn from the material you added to the job, and lists the sources it used.',
    icon: (
      <path d="M5 4h10l4 4v12H5zM14 4v5h5M8.5 13h7M8.5 16.5h5" />
    ),
  },
  {
    title: 'The shape you need',
    description:
      'Pick Summary, Bullet points, Briefing doc, or FAQ. Each answer arrives already written that way.',
    icon: <path d="M4 6h3M10 6h10M4 12h3M10 12h10M4 18h3M10 18h10" />,
  },
  {
    title: 'Export in one click',
    description:
      'Download any result as a Markdown file with the question, the answer, and its sources.',
    icon: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />,
  },
];

const STEPS = [
  {
    title: 'Create a job and add your sources',
    description: 'Give the work a name, then paste in text or upload .txt and .md files.',
  },
  {
    title: 'Choose an output style and ask',
    description: 'Pick the shape of answer you want, then chat with your sources.',
  },
  {
    title: 'Read the result and export it',
    description: 'The answer lands in the output box, ready to download as a file.',
  },
];

const LOGOS = ['Northwind', 'Acme', 'Globex', 'Initech', 'Hooli'];

const FOOTER_COLUMNS = [
  { heading: 'Product', links: ['Features', 'How it works', 'Pricing'] },
  { heading: 'Company', links: ['About', 'Blog', 'Careers'] },
  { heading: 'Resources', links: ['Documentation', 'Help centre', 'Privacy'] },
];

function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#4f46e5" />
        <path d="M10 9h12M10 16h12M10 23h7" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      Jobbook
    </span>
  );
}

// "/" — the public marketing page. Always reachable, signed in or not.
export default function LandingPage() {
  return (
    <div className="bg-white text-[#0a0a0a]">
      {/* 1. Top nav */}
      <header className="sticky top-0 z-10 border-b border-neutral-200/70 bg-white/90 backdrop-blur">
        <nav className={`${container} flex h-16 items-center justify-between gap-4`}>
          <Link to="/" aria-label="Jobbook home">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-5 text-sm sm:gap-7">
            <a href="#features" className="hidden text-neutral-600 hover:text-[#0a0a0a] sm:inline">
              Features
            </a>
            <a href="#pricing" className="hidden text-neutral-600 hover:text-[#0a0a0a] sm:inline">
              Pricing
            </a>
            <Link to="/login" data-testid="nav-login" className="text-neutral-600 hover:text-[#0a0a0a]">
              Log in
            </Link>
            <Link to="/signup" data-testid="nav-signup" className={`${primaryButton} px-4 py-2`}>
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* 2. Hero */}
        <section className="py-24">
          <div className={`${container} text-center`}>
            <h1 className="mx-auto max-w-5xl text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Answers from your own documents, in the shape you need.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-neutral-600">
              Create a job, add your sources, pick an output style, and ask. Jobbook answers only
              from your material, shows which sources it used, and exports the result as a file.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
              <Link
                to="/signup"
                data-testid="hero-cta-signup"
                className={`${primaryButton} px-6 py-3 text-base`}
              >
                Get started — it's free
              </Link>
              <Link
                to="/login"
                data-testid="hero-login"
                className="text-base font-medium text-neutral-700 hover:text-[#0a0a0a]"
              >
                Log in <span aria-hidden="true">→</span>
              </Link>
            </div>
            <HeroMockup />
          </div>
        </section>

        {/* 3. Three-up feature row */}
        <section id="features" className="scroll-mt-16 border-t border-neutral-200 bg-neutral-50 py-24">
          <div className={container}>
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight md:text-4xl">
              Built for people who work from documents.
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-neutral-600">
              A tender pack, a set of interview notes, a client brief. Stop re-reading to find one
              answer, then re-writing it for someone else.
            </p>
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="rounded-2xl border border-neutral-200 bg-white p-7">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {feature.icon}
                    </svg>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{feature.title}</h3>
                  <p className="mt-2 leading-relaxed text-neutral-600">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. How it works */}
        <section id="how-it-works" className="scroll-mt-16 border-t border-neutral-200 py-24">
          <div className={container}>
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">How it works</h2>
            <ol className="mt-14 grid gap-10 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-sm font-semibold">
                    {index + 1}
                  </div>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-neutral-600">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Social proof strip */}
        <section className="border-t border-neutral-200 bg-neutral-50 py-14">
          <div className={`${container} text-center`}>
            <p className="text-sm text-neutral-500">Trusted by teams at</p>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
              {LOGOS.map((name) => (
                <li
                  key={name}
                  className="select-none text-xl font-bold tracking-tight text-neutral-400 md:text-2xl"
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6. Final CTA. The nav's "Pricing" link lands here: Jobbook has no paid plans. */}
        <section id="pricing" className="scroll-mt-16 border-t border-neutral-200 py-24">
          <div className={`${container} text-center`}>
            <h2 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-5xl">
              Ready to put your documents to work?
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-neutral-600">
              Create your first job in under a minute. Jobbook is free, with no plans to choose
              between.
            </p>
            <Link
              to="/signup"
              data-testid="footer-cta-signup"
              className={`${primaryButton} mt-10 px-8 py-4 text-lg`}
            >
              Get started
            </Link>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="border-t border-neutral-200 bg-neutral-50">
        <div className={`${container} py-16`}>
          <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <Wordmark />
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-neutral-500">
                Ask questions of your own documents and export the answers.
              </p>
            </div>
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading}>
                <h3 className="text-sm font-semibold">{column.heading}</h3>
                <ul className="mt-4 space-y-3 text-sm text-neutral-600">
                  {column.links.map((label) => (
                    <li key={label}>
                      <a href="#" className="hover:text-[#0a0a0a]">
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-14 border-t border-neutral-200 pt-6 text-sm text-neutral-500">
            © {new Date().getFullYear()} Jobbook. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
