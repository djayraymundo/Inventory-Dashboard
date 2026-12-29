"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { signFont } from "@/app/fonts/sign";
import Sidebar from "./Sidebar";

interface AppShellContextValue {
  openNav: () => void;
  navTriggerRef: React.RefObject<HTMLButtonElement | null>;
  navOpen: boolean;
}

const AppShellContext = createContext<AppShellContextValue | null>(null);

// Sidebar is always visible on lg+; below that it is a slide-in drawer opened from the TopBar.
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const navTriggerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const closeNav = useCallback(() => {
    // The button cannot take focus until the page behind the drawer stops being inert.
    flushSync(() => setNavOpen(false));
    navTriggerRef.current?.focus();
  }, []);

  // Close after navigating, and when the viewport grows into the desktop layout.
  useEffect(() => setNavOpen(false), [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onChange = () => desktop.matches && setNavOpen(false);
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <AppShellContext.Provider value={{ openNav: () => setNavOpen(true), navTriggerRef, navOpen }}>
      <div className={`flex min-h-screen ${signFont.variable}`}>
        <Sidebar
          open={navOpen}
          onClose={closeNav}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />
        {/* Page behind the open drawer is inert, like a modal dialog. */}
        <div
          className={`flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-200 motion-reduce:transition-none ${
            collapsed ? "lg:ml-16" : "lg:ml-64"
          }`}
          inert={navOpen}
        >
          {children}
        </div>
      </div>
    </AppShellContext.Provider>
  );
}

export function useAppShell() {
  const context = useContext(AppShellContext);
  if (!context) throw new Error("useAppShell must be used within AppShell");
  return context;
}
