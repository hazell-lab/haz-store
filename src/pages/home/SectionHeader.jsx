// heading block used by the home sections: a small label, a serif title and an optional note
export function SectionHeader({ kicker, title, id, subtitle, split = true, action }) {
  return (
    <header className={"section-header reveal" + (split ? " section-header-split" : "")}>
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h2 className="section-title" id={id}>
          {title}
        </h2>
      </div>
      {(subtitle || action) && (
        <div className="section-aside">
          {subtitle && <p className="section-subtitle">{subtitle}</p>}
          {action}
        </div>
      )}
    </header>
  );
}
