import Link from "next/link";
import FigureFrame from "./FigureFrame";
import LiveOrderBook from "./LiveOrderBook";
import PhoneReveal from "./PhoneReveal";
import MonteCarloLab from "./MonteCarloLab";
import SpeedupChart from "./SpeedupChart";
import VolRatios, { VolSummary } from "./figures/VolRatios";
import { localPath } from "@/src/lib/seo";
import type { Dict } from "@/src/content";
import type { Lang } from "@/src/content/types";

interface ProjectLink {
  label: string;
  href: string;
  /** Internal page path (language-neutral). External links open in a new tab. */
  internal?: boolean;
}

function Project({
  id,
  title,
  plain,
  facts,
  links,
  lang,
  extra,
  children,
}: {
  /** Anchor of the card, for links from the proof strip. */
  id: string;
  title: string;
  plain: string;
  facts: string[];
  links: ProjectLink[];
  lang: Lang;
  /** More evidence under the facts, in the text column. */
  extra?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <article id={id} className="mt-12 scroll-mt-20 border-t border-line pt-10 md:mt-16">
      <div className={`grid gap-10 [&>*]:min-w-0 ${children ? "lg:grid-cols-12 lg:gap-x-6" : ""}`}>
        {/* Beside a tall demo, the text column travels with it instead of leaving a void under the links. */}
        <div className={children ? "lg:sticky lg:top-24 lg:col-span-5 lg:self-start" : ""}>
          <h3 className="font-display text-h3 font-medium tracking-tight">{title}</h3>
          <p className="mt-3 mb-6 max-w-[40rem] text-prose leading-relaxed text-ink text-pretty">{plain}</p>
          <ul className="max-w-[40rem] space-y-3 text-ink-2">
            {facts.map((f) => (
              <li key={f} className="relative pl-6 leading-relaxed before:absolute before:top-[0.8em] before:left-0 before:h-px before:w-3.5 before:bg-ink">
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-6 flex flex-wrap gap-x-7 gap-y-3">
            {links.map((l) =>
              l.internal ? (
                <Link key={l.href} href={localPath(lang, l.href)} className="link link-tap font-medium">
                  {l.label}
                </Link>
              ) : (
                <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="link link-tap">
                  {l.label}
                </a>
              ),
            )}
          </p>
          {extra && <div className="mt-12 max-w-[40rem]">{extra}</div>}
        </div>
        {children && <div className="lg:col-span-6 lg:col-start-7">{children}</div>}
      </div>
    </article>
  );
}

export default function Work({ t, figures, lang }: { t: Dict["work"]; figures: Dict["figures"]; lang: Lang }) {
  return (
    <section id="work" className="border-t border-line-2 py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-6">
          <h2 className="font-display text-h2 font-semibold tracking-[-0.02em] lg:col-span-5">{t.title}</h2>
          <p className="text-lead leading-relaxed text-pretty text-ink-2 lg:col-span-6 lg:col-start-7">{t.lede}</p>
        </div>

        <Project
          lang={lang}
          id="order-book"
          title={t.orderBook.title}
          plain={t.orderBook.plain}
          facts={t.orderBook.facts}
          links={[
            { label: t.orderBook.caseCta, href: "/work/order-book", internal: true },
            { label: t.orderBook.repo, href: "https://github.com/Ahmed-Berrada/Order_Book" },
            { label: t.orderBook.prototype, href: "https://github.com/Ahmed-Berrada/lob-engine" },
          ]}
        >
          <PhoneReveal label={t.orderBook.show}>
            <LiveOrderBook t={t.orderBookUi} lang={lang} />
            <p className="mt-3 text-small text-muted">{t.orderBook.demo}</p>
          </PhoneReveal>
        </Project>

        <Project
          lang={lang}
          id="volarena"
          title={t.volarena.title}
          plain={t.volarena.plain}
          facts={t.volarena.facts}
          links={[
            { label: t.volarena.caseCta, href: "/work/volarena", internal: true },
            { label: t.volarena.leaderboard, href: "https://ahmed-berrada.github.io/volarena/" },
            { label: t.volarena.repo, href: "https://github.com/Ahmed-Berrada/volarena" },
          ]}
        >
          {/* The full table from a tablet up; on a phone, its three-line summary (the table is in the case study). */}
          <div className="hidden md:block">
            <FigureFrame>
              <VolRatios t={figures.vol} lang={lang} horizons={["1h"]} id="vol-home" />
            </FigureFrame>
          </div>
          <div className="md:hidden">
            <VolSummary title={t.volarena.summaryTitle} item={t.volarena.summaryItem} week={t.volarena.summaryWeek} lang={lang} />
          </div>
        </Project>

        <Project
          lang={lang}
          id="pricer"
          title={t.pricer.title}
          plain={t.pricer.plain}
          facts={t.pricer.facts}
          links={[
            { label: t.pricer.note, href: "/writing/monte-carlo-against-black-scholes", internal: true },
            { label: t.pricer.repo, href: "https://github.com/Ahmed-Berrada/Monte-Carlo-Option-Pricing" },
          ]}
        >
          <PhoneReveal label={t.pricer.show}>
            <MonteCarloLab t={t.mcUi} lang={lang} />
            <p className="mt-3 text-small text-muted">{t.pricer.demo}</p>
          </PhoneReveal>
          <div className="mt-6">
            <FigureFrame>
              <SpeedupChart t={t.pricerChart} lang={lang} />
            </FigureFrame>
          </div>
        </Project>

        {/* Smaller projects: a name, a sentence and the code. No figures. */}
        <div className="mt-12 border-t border-line pt-10 md:mt-16">
          <h3 className="font-display text-title font-medium tracking-tight">{t.more.title}</h3>
          <ul className="mt-5 grid gap-x-6 gap-y-6 md:grid-cols-3">
            {t.more.items.map((m) => (
              <li key={m.href}>
                <a href={m.href} target="_blank" rel="noreferrer" className="link link-tap font-medium">
                  {m.name}
                </a>
                <p className="mt-1 text-small leading-relaxed text-pretty text-ink-2">{m.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
