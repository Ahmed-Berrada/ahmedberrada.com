import MetroMap from "./MetroMap";
import type { Dict } from "@/src/content";

function Block({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`border-t border-line pt-5 ${className}`}>
      <p className="text-small font-medium text-ink-2">{title}</p>
      <div className="mt-3 text-small leading-relaxed text-ink-2">{children}</div>
    </div>
  );
}

/** The path as a metro map, then education, tools and languages side by side: reference material, kept compact. */
export default function Background({ t }: { t: Dict["background"] }) {
  const tools = (
    <dl className="space-y-1.5">
      {t.tools.map((r) => (
        <div key={r.label}>
          <dt className="inline font-medium text-ink">{r.label}: </dt>
          <dd className="inline">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <section id="about" className="border-t border-line-2 py-14 md:py-20">
      {/* links to the section's earlier name still land here */}
      <span id="background" />
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <h2 className="font-display text-h2 font-semibold tracking-[-0.02em]">{t.title}</h2>
        <p className="mt-5 mb-10 max-w-[40rem] text-prose leading-relaxed text-pretty text-ink-2">{t.intro}</p>
        <MetroMap stops={t.stops} lines={t.lines} label={t.metroLabel} />
        <div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-x-6">
          <Block title={t.educationTitle} className="lg:col-span-4">
            <p>{t.education}</p>
            <p className="mt-3">
              <span className="font-medium text-ink">{t.certificationTitle}: </span>
              {t.certification}
            </p>
          </Block>
          {/* Reference material: open on wider screens, one tap away on a phone. */}
          <div className="hidden md:block lg:col-span-5">
            <Block title={t.toolsTitle}>{tools}</Block>
          </div>
          <details className="group border-t border-line pt-5 md:hidden">
            <summary className="link-tap flex cursor-pointer list-none items-center justify-between text-small font-medium text-ink-2">
              {t.toolsTitle}
              <span aria-hidden className="text-base leading-none text-ink transition-transform group-open:rotate-45">+</span>
            </summary>
            <div className="mt-3 text-small leading-relaxed text-ink-2">{tools}</div>
          </details>
          <Block title={t.languagesTitle} className="lg:col-span-3">
            <p>{t.languages}</p>
          </Block>
        </div>
      </div>
    </section>
  );
}
