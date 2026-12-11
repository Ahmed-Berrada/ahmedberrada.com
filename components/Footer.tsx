import Link from "next/link";
import { localPath } from "@/src/lib/seo";
import { fill } from "@/src/lib/format";
import { getCases, getNotes, type Dict } from "@/src/content";
import type { Lang } from "@/src/content/types";

export default function Footer({ t, lang, altPath }: { t: Dict; lang: Lang; altPath: string }) {
  // The year of the latest content change, not of the build: a static page built in December would otherwise
  // show last year's date all January.
  const year = [...getCases(lang).map((c) => c.updated), ...getNotes(lang).map((n) => n.date)].sort().at(-1)?.slice(0, 4);
  return (
    <footer className="mx-auto w-full max-w-7xl px-5 pt-8 pb-12 md:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 border-t border-line pt-8 text-small text-ink-2">
        <p>
          {fill(t.footer.rights, { year: year ?? "" })}. {t.footer.live}
        </p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href={localPath(lang, "/writing")} className="link link-tap">
            {t.nav.writing}
          </Link>
          <a href={altPath} hrefLang={t.nav.switchLang} lang={t.nav.switchLang} className="link link-tap">
            {t.nav.switchLabel}
          </a>
        </p>
      </div>
    </footer>
  );
}
