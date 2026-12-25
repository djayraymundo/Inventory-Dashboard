"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Boxes,
  AlertTriangle,
  ArrowLeftRight,
  FileBarChart2,
  Settings,
  Warehouse,
  LogOut,
  UsersRound,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { logout } from "@/app/login/actions";
import { useInventory } from "@/lib/inventory-context";
import { useSession } from "@/lib/session-context";

const navGroups = [
  {
    label: "Overview",
    items: [{ name: "Dashboard", href: "/", icon: LayoutDashboard }],
  },
  {
    label: "Inventory",
    items: [
      { name: "Inventory", href: "/inventory", icon: Boxes },
      { name: "Low Stock", href: "/low-stock", icon: AlertTriangle, badge: "lowStock" as const },
      { name: "Incoming/Outgoing", href: "/incoming-outgoing", icon: ArrowLeftRight },
    ],
  },
  {
    label: "Insights",
    items: [{ name: "Reports", href: "/reports", icon: FileBarChart2 }],
  },
  {
    label: "Manage",
    items: [
      { name: "Users", href: "/users", icon: UsersRound, adminOnly: true },
      { name: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export default function Sidebar({ open, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  // Collapse is desktop-only; hidden labels stay readable to screen readers.
  const hideLabel = collapsed ? "lg:sr-only" : "";
  const pathname = usePathname();
  const { items } = useInventory();
  const { isAdmin } = useSession();
  const panelRef = useRef<HTMLElement>(null);
  const lowStockCount = items.filter(
    (item) => item.status === "Low Stock" || item.status === "Out of Stock"
  ).length;

  // Drawer mode only (below lg): move focus in on open, close on Escape.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={onClose} />
      )}
      <aside
        ref={panelRef}
        {...(open ? { role: "dialog", "aria-modal": true, "aria-label": "Navigation" } : {})}
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-sidebar transition-[transform,visibility,width] duration-200 motion-reduce:transition-none lg:visible lg:translate-x-0 ${
          collapsed ? "lg:w-16" : ""
        } ${
          open ? "visible translate-x-0 shadow-2xl" : "invisible -translate-x-full"
        }`}
      >
        <div className={`flex items-center justify-between gap-2 px-5 py-5 ${collapsed ? "lg:px-3.5" : ""}`}>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center">
              <Warehouse className="h-6 w-6 text-white" />
            </div>
            <div className={`whitespace-nowrap ${hideLabel}`}>
              <p className="text-sm font-semibold text-white">StockPilot</p>
              <p className="text-xs text-sidebar-foreground">Inventory System</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-sidebar-foreground hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-sidebar-ring lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => !("adminOnly" in item) || isAdmin);
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <p className={`mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground ${hideLabel}`}>
                  {group.label}
                </p>
                <ul className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const isActive =
                      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                    const Icon = item.icon;
                    const badge = "badge" in item && item.badge === "lowStock" ? lowStockCount : 0;
                    return (
                      <li key={item.name}>
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          title={collapsed ? item.name : undefined}
                          className={`relative flex items-center justify-between whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring ${
                            isActive
                              ? "bg-white text-brand-strong"
                              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className={"h-4 w-4 shrink-0"} />
                            <span className={hideLabel}>{item.name}</span>
                          </span>
                          {!!badge && (
                            <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold ${isActive ? "bg-red-600 text-white" : "bg-white text-red-700"} ${hideLabel}`}>
                              {badge}
                            </span>
                          )}
                          {!!badge && collapsed && (
                            <span aria-hidden="true" className="absolute right-1.5 top-1.5 hidden h-2 w-2 rounded-full bg-red-500 ring-2 ring-white lg:block" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border px-3 py-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : undefined}
            className="hidden w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-sidebar-ring lg:flex"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4 shrink-0" /> : <PanelLeftClose className="h-4 w-4 shrink-0" />}
            <span className={hideLabel}>{collapsed ? "Expand sidebar" : "Collapse sidebar"}</span>
          </button>
          <form action={logout}>
            <button
              type="submit"
              title={collapsed ? "Sign out" : undefined}
              className="flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white focus-visible:outline-2 focus-visible:outline-sidebar-ring"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className={hideLabel}>Sign out</span>
            </button>
          </form>
          <p className={`whitespace-nowrap px-3 pt-2 text-xs text-sidebar-foreground ${collapsed ? "lg:hidden" : ""}`}>v1.0.0</p>
        </div>
      </aside>
    </>
  );
}
