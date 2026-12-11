import Footer from "./Footer";
import Navbar from "./Navbar";
import { availableCvs } from "@/src/content/cv";
import { getDict } from "@/src/content";
import { localPath } from "@/src/lib/seo";
import type { Lang } from "@/src/content/types";

interface Props {
  lang: Lang;
  /** The same page in the other language, as a path in that language (see localPath). */
  path: string;
  children: React.ReactNode;
}

/** Navbar, main landmark and footer around a page. `path` is the language-neutral path. */
export default function SiteShell({ lang, path, children }: Props) {
  const t = getDict(lang);
  const other: Lang = lang === "en" ? "fr" : "en";
  const altPath = localPath(other, path);
  const cv = availableCvs().find((c) => c.lang === lang.toUpperCase());
  return (
    <>
      <Navbar t={t.nav} lang={lang} altPath={altPath} cvHref={cv?.href ?? null} />
      {/* On a short page the footer still sits at the bottom of the screen. */}
      <div className="flex min-h-dvh flex-col">
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer t={t} lang={lang} altPath={altPath} />
      </div>
    </>
  );
}
