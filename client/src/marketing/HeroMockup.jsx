// A stylised picture of the job workspace for the landing page hero.
// It is decoration only: plain boxes and text, hidden from screen readers.

function PanelTitle({ children }) {
  return (
    <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
      {children}
    </div>
  );
}

function SourceCard({ number, title, size }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-2.5">
      <div className="truncate text-xs font-medium text-neutral-800">
        <span className="mr-1 text-neutral-400">[{number}]</span>
        {title}
      </div>
      <div className="mt-0.5 text-[11px] text-neutral-400">{size}</div>
    </div>
  );
}

export default function HeroMockup() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto mt-16 max-w-5xl overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left shadow-[0_30px_80px_-30px_rgba(10,10,10,0.25)]"
    >
      {/* Window bar */}
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-neutral-300" />
        <span className="ml-3 truncate text-xs font-medium text-neutral-500">
          Riverside Council cleaning tender
        </span>
      </div>

      {/* Output style row */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 px-4 py-3">
        <span className="mr-1 text-[11px] font-medium text-neutral-500">Output style</span>
        {['Summary', 'Bullet points', 'Briefing doc', 'FAQ'].map((label) => (
          <span
            key={label}
            className={
              'rounded-full border px-2.5 py-1 text-[11px] font-medium ' +
              (label === 'Bullet points'
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-neutral-200 text-neutral-600')
            }
          >
            {label}
          </span>
        ))}
      </div>

      {/* Three panels */}
      <div className="grid grid-cols-1 bg-neutral-50 md:grid-cols-[220px_1fr_1fr]">
        <div className="hidden border-r border-neutral-200 p-4 md:block">
          <PanelTitle>Sources</PanelTitle>
          <div className="space-y-2">
            <SourceCard number={1} title="Tender specification v2" size="18,432 characters" />
            <SourceCard number={2} title="2025-harbour-trust-winning-bid.md" size="9,210 characters" />
            <div className="rounded-lg border border-dashed border-neutral-300 p-2.5 text-center text-[11px] text-neutral-400">
              + Add source
            </div>
          </div>
        </div>

        <div className="hidden border-r border-neutral-200 p-4 md:block">
          <PanelTitle>Chat</PanelTitle>
          <div className="space-y-3">
            <div className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-indigo-600 px-3 py-2 text-xs text-white">
              What are the mandatory requirements for bidders?
            </div>
            <div className="max-w-[90%] space-y-1.5 rounded-2xl rounded-bl-sm border border-indigo-200 bg-white px-3 py-2.5">
              <div className="h-2 w-11/12 rounded bg-neutral-200" />
              <div className="h-2 w-10/12 rounded bg-neutral-200" />
              <div className="h-2 w-8/12 rounded bg-neutral-200" />
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2">
              <span className="flex-1 text-[11px] text-neutral-400">Ask a question about your sources</span>
              <span className="rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-medium text-white">
                Send
              </span>
            </div>
          </div>
        </div>

        <div className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <PanelTitle>Output</PanelTitle>
            <span className="rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-medium text-white">
              Export
            </span>
          </div>
          <div className="rounded-lg border border-neutral-200 bg-white p-4">
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
              Bullet points
            </span>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-neutral-700">
              <li>Bidders must hold ISO 9001 certification at the time of submission [1]</li>
              <li>Three public-sector references from the last five years are required [1]</li>
              <li>The Harbour Trust bid already evidenced both, so the documents can be reused [2]</li>
            </ul>
            <div className="mt-4 border-t border-neutral-100 pt-3 text-[11px] text-neutral-500">
              <div className="font-semibold uppercase tracking-wider text-neutral-400">Sources used</div>
              <div className="mt-1">Tender specification v2</div>
              <div>2025-harbour-trust-winning-bid.md</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
