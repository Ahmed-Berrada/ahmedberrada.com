import type { Dict } from "@/src/content";

/**
 * Three figures under the hero, each a link to the section that explains it. Every one says what it measures and
 * where it comes from, and then appears nowhere else on the home page.
 */
export default function ProofStrip({ t }: { t: Dict["proof"] }) {
  return (
    <section aria-label={t.label} className="border-t border-line-2">
      <dl className="mx-auto grid max-w-7xl gap-x-12 px-5 md:grid-cols-3 md:px-8">
        {t.items.map((it) => (
          <div key={it.value} className="flex flex-col border-b border-line py-6 last:border-b-0 md:border-b-0 md:py-9">
            <dt className="text-[15px] leading-snug text-pretty text-ink-2 md:max-w-[22rem]">
              {it.text}{" "}
              <a href={it.href} className="link font-medium text-ink">
                {it.source}
              </a>
            </dt>
            {/* the value is the definition; shown first, read after its label */}
            <dd className="order-first mb-2 font-mono text-[28px] leading-none font-medium tabular">{it.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
