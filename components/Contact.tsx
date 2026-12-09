import CopyEmail from "./CopyEmail";
import ProximityText from "./ProximityText";
import { LINKS } from "@/src/lib/seo";
import type { Dict } from "@/src/content";

interface Props {
  t: Dict["contact"];
  /** CV PDF in this page's language. Null when not published. */
  cvHref: string | null;
}

/** Email first: a mail link, a copy button, then one row: a 15-minute call, the CV and the two profiles. No form to run or lose messages in.
 * A server component: only the copy button and the headline are interactive. */
export default function Contact({ t, cvHref }: Props) {
  return (
    <section id="contact" className="border-t border-line-2 py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <h2 className="max-w-[56rem] font-display text-[clamp(38px,4.5vw,64px)] leading-[0.95] font-semibold tracking-[-0.02em] text-balance">
          <ProximityText text={t.title} rest={{ wght: 560, wdth: 88 }} peak={{ wght: 800, wdth: 94 }} radius={160} />
        </h2>
        <p className="mt-8 max-w-[38rem] text-xl leading-relaxed text-ink-2 text-pretty">{t.lede}</p>

        <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3">
          <a href={`mailto:${LINKS.email}`} className="link font-display text-2xl md:text-4xl">
            {LINKS.email}
          </a>
          <CopyEmail copy={t.copy} copied={t.copied} />
        </div>
        <p className="mt-6 flex flex-wrap gap-x-7 gap-y-2">
          <a href={LINKS.booking} target="_blank" rel="noreferrer" className="link link-tap font-medium">
            {t.booking}
          </a>
          <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="link link-tap">
            {t.linkedin}
          </a>
          <a href={LINKS.github} target="_blank" rel="noreferrer" className="link link-tap">
            {t.github}
          </a>
          {cvHref && (
            <a href={cvHref} download className="link link-tap">
              {t.cv}
            </a>
          )}
        </p>
      </div>
    </section>
  );
}
