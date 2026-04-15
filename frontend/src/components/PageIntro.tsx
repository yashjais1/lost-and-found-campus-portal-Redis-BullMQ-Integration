import type { ReactNode } from 'react';

type PageIntroProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  compact?: boolean;
};

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
  compact = false,
}: PageIntroProps) {
  return (
    <header className={`page-intro${compact ? ' page-intro-compact' : ''}`}>
      <div className="page-intro-copy">
        {eyebrow ? <p className="page-intro-eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? <p className="page-intro-description">{description}</p> : null}
      </div>
      {actions ? <div className="page-intro-actions">{actions}</div> : null}
    </header>
  );
}
