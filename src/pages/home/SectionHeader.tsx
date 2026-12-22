import type { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  id: string;
  subtitle?: string;
  action?: ReactNode;
}

// heading block used by the home sections: a title, and an optional note or link beside it
export function SectionHeader({ title, id, subtitle, action }: SectionHeaderProps) {
  return (
    <header className="section-header section-header-split">
      <h2 className="section-title" id={id}>
        {title}
      </h2>
      {(subtitle || action) && (
        <div className="section-aside">
          {subtitle && <p className="section-subtitle">{subtitle}</p>}
          {action}
        </div>
      )}
    </header>
  );
}
