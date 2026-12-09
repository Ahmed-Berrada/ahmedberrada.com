import Link from "next/link";
import { localPath } from "@/src/lib/seo";
import type { Dict } from "@/src/content";
import type { Lang } from "@/src/content/types";

/**
 * The flagship: the project in a few sentences, then what was built, in order, from joining to delivery. Each
 * figure appears once, in the step it belongs to. The radio demo lives in the case study.
 */
export default function Siemens({ t, lang }: { t: Dict["siemens"]; lang: Lang }) {
  const last = t.path.length - 1;
  return (
    <section id="siemens" className="border-t border-line-2 py-14 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 md:gap-14 md:px-8 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <p className="text-ink-2">{t.since}</p>
          <h2 className="mt-4 font-display text-h2 font-semibold tracking-[-0.015em]">{t.title}</h2>
          <p className="mt-3 text-prose text-ink-2">{t.subtitle}</p>
          <p className="mt-6 max-w-[36rem] text-lead leading-relaxed text-pretty md:mt-8">{t.lede}</p>
          <p className="mt-8">
            <Link href={localPath(lang, "/work/cbtc-validation")} className="link link-tap font-medium">
              {t.caseCta}
            </Link>
          </p>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <p className="text-small font-medium text-ink-2">{t.pathLabel}</p>
          <ol className="relative mt-6">
            {/* the line the steps hang on */}
            <span aria-hidden className="absolute top-2 bottom-2 left-[7px] w-0.5 bg-ink" />
            {t.path.map((step, i) => (
              <li key={step.text} className="relative grid grid-cols-[1.75rem_1fr] gap-x-3 pb-5 last:pb-0 md:pb-7">
                <span
                  aria-hidden
                  className={`relative mt-1.5 block rounded-full border-[3px] border-ink ${
                    i === last ? "size-4 bg-accent" : step.when ? "size-4 bg-ink" : "ml-[3px] size-2.5 border-2 bg-ground"
                  }`}
                />
                <div>
                  {step.when && <p className="font-mono text-micro text-ink-2 tabular">{step.when}</p>}
                  <p className={`text-small leading-relaxed text-pretty md:text-base ${i === last ? "font-medium text-ink" : "text-ink-2"}`}>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
