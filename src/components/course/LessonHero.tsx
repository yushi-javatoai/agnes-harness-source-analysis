import type { ReactNode } from 'react';

export function LessonHero({
  kicker,
  title,
  lede,
  meta,
  actions,
  figure,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  figure?: ReactNode;
}) {
  return (
    <header className="lesson-hero">
      {kicker ? <div className="lesson-hero__kicker">{kicker}</div> : null}
      <h1 className="lesson-hero__title">{title}</h1>
      {lede ? <p className="lesson-hero__lede">{lede}</p> : null}
      {meta ? <div className="lesson-hero__meta">{meta}</div> : null}
      {actions ? <div className="lesson-hero__actions">{actions}</div> : null}
      {figure ? <figure className="lesson-hero__figure">{figure}</figure> : null}
    </header>
  );
}
