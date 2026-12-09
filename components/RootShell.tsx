import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import ScrollStops from "./ScrollStops";
import { body, display, mono } from "@/src/lib/fonts";
import type { Lang } from "@/src/content/types";

/** Applies a remembered light/dark choice before the first paint, so the page never flashes the other theme. */
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

/** The <html> and <body> of every page; each language group renders it with its own lang. */
export default function RootShell({ lang, skip, children }: { lang: Lang; skip: string; children: React.ReactNode }) {
  return (
    // The script below may set data-theme before React hydrates: that attribute is expected to differ.
    <html lang={lang} className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        {/* first thing in the body: runs before anything is painted */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <a href="#main" className="skip-link">
          {skip}
        </a>
        {children}
        <ScrollStops />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
