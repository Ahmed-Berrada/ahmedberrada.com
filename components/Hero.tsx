import ProximityText from "./ProximityText";
import TrainGraphCanvas from "./TrainGraphCanvas";
import { crosstownStations } from "@/src/content/crosstown";
import { LINKS } from "@/src/lib/seo";
import type { Dict } from "@/src/content";

interface Props {
  t: Dict["hero"];
  /** CV PDF in this page's language. Null when not published. */
  cvHref: string | null;
}

/**
 * The ten-second answer, inside the first screen: who (the name, largest), what (the role, trading and market systems
 * first), what for (the permanent-role line), the proof in plain words, and how to reach (email, CV, a 15-minute
 * call). The Crosstown graph sits beside the text, not under it.
 */
export default function Hero({ t, cvHref }: Props) {
  return (
    <section id="top" className="pt-16">
      <div className="mx-auto max-w-7xl px-5 pt-12 pb-14 md:px-8 md:pt-16 xl:grid xl:grid-cols-12 xl:items-start xl:gap-x-6 xl:pt-16">
        <div className="xl:col-span-6">
          <h1 className="font-display text-[clamp(56px,14vw,112px)] leading-[0.9] xl:text-[clamp(56px,8vw,112px)] tracking-[-0.02em]">
            <ProximityText text={t.name} rest={{ wght: 600, wdth: 86 }} peak={{ wght: 800, wdth: 92 }} radius={170} />
          </h1>
          <p className="mt-6 max-w-[36rem] text-lead leading-snug text-pretty">{t.role}</p>
          <p className="mt-6 flex items-start gap-3 font-medium">
            <span aria-hidden className="mt-1.5 size-3 shrink-0 bg-accent" />
            {t.open}
          </p>
          {/* The proof, in plain words, inside the first screen. Its figures are in the Siemens section below. */}
          <p className="mt-4 max-w-[34rem] border-l-2 border-ink pl-4 font-medium text-pretty">{t.proof}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${LINKS.email}`}
              className="rounded-[3px] bg-ink px-4 py-3 font-medium sm:px-5 text-ground transition-colors duration-200 hover:bg-ink-2 active:scale-[0.98]"
            >
              {t.email}
            </a>
            {cvHref && (
              <a href={cvHref} download className="rounded-[3px] border border-ui px-4 py-3 font-medium sm:px-5 transition-colors duration-200 hover:border-ink active:scale-[0.98]">
                {t.cv}
              </a>
            )}
            <a href={LINKS.booking} target="_blank" rel="noreferrer" className="link link-tap ml-1 font-medium">
              {t.booking}
            </a>
          </div>
        </div>

        <div className="mt-10 h-[300px] sm:h-[360px] xl:col-span-6 xl:col-start-7 xl:mt-3 xl:h-[480px] xl:pl-10">
          <TrainGraphCanvas labels={t.graph} stations={crosstownStations} />
        </div>
      </div>
    </section>
  );
}
