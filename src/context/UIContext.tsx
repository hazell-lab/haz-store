import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

// which side panel is open
type Panel = "cart" | "filters";

interface UIValue {
  panel: Panel | null;
  openPanel: (name: Panel) => void;
  closePanel: () => void;
}

const UIContext = createContext<UIValue | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);

  const openPanel = useCallback((name: Panel) => setPanel(name), []);
  const closePanel = useCallback(() => setPanel(null), []);

  // stop the page scrolling behind an open panel
  useEffect(() => {
    document.body.classList.toggle("no-scroll", panel !== null);
    return () => document.body.classList.remove("no-scroll");
  }, [panel]);

  const value = useMemo(() => ({ panel, openPanel, closePanel }), [panel, openPanel, closePanel]);
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error("useUI must be used inside UIProvider");
  }
  return context;
}
