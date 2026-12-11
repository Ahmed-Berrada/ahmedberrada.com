import Link from "next/link";
import Blocks from "./Blocks";
import JsonLd from "./JsonLd";
import PageEnd from "./PageEnd";
import SiteShell from "./SiteShell";
import { formatDate } from "./WritingList";
import { getCase, getCases, getDict } from "@/src/content";
import { SITE_URL, authorRef, breadcrumbJsonLd, localPath } from "@/src/lib/seo";
import type { Lang } from "@/src/content/types";
import { notFound } from "next/navigation";

/** One case study in the shared template: problem, constraints, approach, measured result, reproduce, next. */
export default function CasePage({ lang, slug }: { lang: Lang; slug: string }) {
  const t = getDict(lang);
  const c = getCase(lang, slug);
  if (!c) notFound();
  const cases = getCases(lang);
  const following = cases[(cases.findIndex((x) => x.slug === c.slug) + 1) % cases.length];
  return (
    <SiteShell lang={lang} path={`/work/${c.slug}`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TechArticle",
          headline: c.title,
          description: c.plain,
          dateModified: c.updated,
          inLanguage: lang,
          mainEntityOfPage: SITE_URL + localPath(lang, `/work/${c.slug}`),
          author: authorRef(lang),
          ...(c.repos.length
            ? { about: c.repos.map((r) => ({ "@type": "SoftwareSourceCode", name: r.label, codeRepository: r.href })) }
            : {}),
        }}
      />
      <JsonLd data={breadcrumbJsonLd(lang, [[c.title, `/work/${c.slug}`]])} />
      {/* Same container as the home page, so the article lines up with the nav and the footer. */}
      {/* The 12-column grid of the home page: the header on 8 columns, the facts in a rail on the last 4,
          then the sections across the full width, so every right edge lines up with the nav. */}
      <article className="mx-auto max-w-7xl px-5 pt-32 pb-24 md:px-8 lg:grid lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-8">
          <p>
            <Link href={`${localPath(lang, "/")}#work`} className="link link-tap text-small">
              {t.case.back}
            </Link>
          </p>
          <h1 className="mt-6 max-w-[48rem] font-display text-h1 leading-[0.98] font-semibold tracking-[-0.02em] text-balance">{c.title}</h1>
          <p className="mt-6 max-w-[40rem] text-lead leading-relaxed text-pretty">{c.plain}</p>
        </div>

        <dl className="mt-10 grid gap-x-10 gap-y-3 border-y border-line py-6 text-small sm:grid-cols-[8rem_1fr] lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:mt-14 lg:grid-cols-1 lg:gap-y-1 lg:self-start lg:border-y-0 lg:border-l lg:py-0 lg:pl-6 lg:[&>dt:not(:first-child)]:mt-4">
            <dt className="text-muted">{t.case.status}</dt>
            <dd className="text-ink-2">{c.status}</dd>
            <dt className="text-muted">{t.case.stack}</dt>
            <dd className="font-mono text-label text-ink-2">{c.stack}</dd>
            <dt className="text-muted">{t.case.updated}</dt>
            <dd className="text-ink-2">{formatDate(c.updated, lang)}</dd>
            {c.repos.length > 0 && (
              <>
                <dt className="text-muted">{t.case.code}</dt>
                <dd className="flex flex-wrap gap-x-6 gap-y-2">
                  {c.repos.map((r) => (
                    <a key={r.href} href={r.href} target="_blank" rel="noreferrer" className="link link-tap">
                      {r.label}
                    </a>
                  ))}
                </dd>
              </>
            )}
        </dl>

        <div className="lg:col-span-12">
          {c.sections.map((s) => (
            <section key={s.id} id={s.id} className="mt-20">
              <h2 className="font-display text-h3 leading-tight font-semibold tracking-[-0.02em]">{t.case.sections[s.id]}</h2>
              <Blocks blocks={s.blocks} lang={lang} />
            </section>
          ))}
          <PageEnd lang={lang} next={following.slug === c.slug ? null : { title: following.title, path: `/work/${following.slug}` }} />
        </div>
      </article>
    </SiteShell>
  );
}
