/**
 * The frame every Work card's figure sits in, so the three read as one family with the live instruments:
 * the sheet surface, a 1px border, the same radius, no shadow.
 */
export default function FigureFrame({ children }: { children: React.ReactNode }) {
  return <div className="rounded-[6px] border border-line-2 bg-sheet p-4 [--scroll-bg:var(--sheet)] md:p-5 [&_figure]:my-0">{children}</div>;
}
