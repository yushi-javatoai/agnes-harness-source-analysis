import type { ReactNode } from 'react';
import { useReveal } from './Reveal';

export function Station({
  id,
  no,
  title,
  hint,
  children,
  className = '',
}: {
  id?: string;
  no: string;
  title: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useReveal<HTMLElement>();
  return (
    <section id={id} data-num={no} className={`station reveal ${className}`.trim()} ref={ref}>
      <header className="station-head">
        <span className="station-no">第 {Number(no)} 站</span>
        <h2>{title}</h2>
      </header>
      {hint ? <p className="station-hint">{hint}</p> : null}
      <div className="station-body">{children}</div>
    </section>
  );
}
