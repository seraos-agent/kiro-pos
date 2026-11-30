"use client"

import { useUiStore, type ActiveView, type Theme, type BusinessPreset } from "@/store/ui-store"
import { cn } from "@/lib/utils"
import {
  ShoppingCart,
  ClipboardList,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Coffee,
  ShoppingBag,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { KiroGhostIcon } from "@/components/chat/kiro-ghost-icon"
import { BrandLockup } from "@/components/layout/brand-lockup"
import { KiroMascot } from "@/components/layout/kiro-mascot"
import { NAV_LABELS } from "@/lib/pos-labels.utils"

/* ------------------------------------------------------------------ */
/* Types & Constants                                                    */
/* ------------------------------------------------------------------ */

interface NavItem {
  id: ActiveView
  label: string
  icon: React.ReactNode
}

const NAV_ITEMS: NavItem[] = [
  { id: "pos",      label: NAV_LABELS.posRegister,  icon: <ShoppingCart size={20} /> },
  { id: "chat",     label: NAV_LABELS.kiroChat,     icon: <KiroGhostIcon className="size-5" /> },
  { id: "shift",    label: NAV_LABELS.shiftReports, icon: <ClipboardList size={20} /> },
  { id: "settings", label: NAV_LABELS.settings,     icon: <Settings size={20} /> },
]

const PRESET_META: Record<BusinessPreset, { label: string; icon: React.ReactNode }> = {
  fnb:    { label: NAV_LABELS.presetFnb,    icon: <Coffee size={14} /> },
  retail: { label: NAV_LABELS.presetRetail, icon: <ShoppingBag size={14} /> },
}

const THEME_META: Record<Theme, { label: string; icon: React.ReactNode }> = {
  light:    { label: NAV_LABELS.themeLight,    icon: <Sun size={14} /> },
  dark:     { label: NAV_LABELS.themeDark,     icon: <Moon size={14} /> },
}

/* ------------------------------------------------------------------ */
/* Sidebar Content (shared between desktop & mobile)                   */
/* ------------------------------------------------------------------ */

interface SidebarContentProps {
  collapsed: boolean
  onClose?: () => void
  onToggle?: () => void
}

function SidebarContent({ collapsed, onClose, onToggle }: SidebarContentProps) {
  const { activeView, setActiveView, preset, togglePreset, theme, cycleTheme } = useUiStore()

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div
        className={cn(
          "flex items-center h-14 px-4 border-b border-border shrink-0",
          collapsed ? "justify-center px-2" : "justify-between"
        )}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggle}
            className="group flex size-9 items-center justify-center rounded-lg text-accent hover:bg-surface-alt transition-colors"
            aria-label={NAV_LABELS.expandSidebar}
            title={NAV_LABELS.expandSidebar}
          >
            <KiroMascot className="size-8 group-hover:hidden" />
            <PanelLeftOpen size={18} className="hidden group-hover:block text-foreground" />
          </button>
        ) : (
          <>
            <BrandLockup />
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label={NAV_LABELS.closeMenu}
              >
                <X size={18} />
              </button>
            )}
            {onToggle && (
              <button
                type="button"
                onClick={onToggle}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-alt hover:text-foreground transition-colors"
                aria-label={NAV_LABELS.collapseSidebar}
                title={NAV_LABELS.collapseSidebar}
              >
                <PanelLeftClose size={18} />
              </button>
            )}
          </>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-3 overflow-y-auto">
        <ul className="space-y-0.5 px-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id
            return (
              <li key={item.id}>
                <button
                  onClick={() => {
                    setActiveView(item.id)
                    onClose?.()
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    !isActive && "hover:bg-surface-alt",
                    isActive
                      ? "bg-surface-alt text-accent dark:bg-accent dark:text-accent-fg dark:shadow-[0_0_18px_rgba(124,92,255,0.45)]"
                      : "text-muted-foreground hover:text-foreground",
                    collapsed && "justify-center px-2"
                  )}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!collapsed && <span>{item.label}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Bottom controls */}
      <div className="shrink-0 border-t border-border p-3 space-y-2">
        {/* Preset switcher */}
        <button
          onClick={togglePreset}
          className={cn(
            "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium",
            "bg-surface-alt hover:bg-border text-foreground transition-colors",
            collapsed && "justify-center px-2"
          )}
          title={collapsed ? `${NAV_LABELS.presetPrefix}: ${PRESET_META[preset].label}` : undefined}
        >
          <span className="shrink-0">{PRESET_META[preset].icon}</span>
          {!collapsed && (
            <span className="truncate">{PRESET_META[preset].label}</span>
          )}
        </button>

        {/* Theme switcher */}
        <button
          onClick={cycleTheme}
          className={cn(
            "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium",
            "bg-surface-alt hover:bg-border text-foreground transition-colors",
            collapsed && "justify-center px-2"
          )}
          title={collapsed ? `${NAV_LABELS.themePrefix}: ${THEME_META[theme].label}` : undefined}
        >
          <span className="shrink-0">{THEME_META[theme].icon}</span>
          {!collapsed && (
            <span className="truncate">{THEME_META[theme].label}</span>
          )}
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Desktop Sidebar                                                      */
/* ------------------------------------------------------------------ */

interface DesktopSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function DesktopSidebar({ collapsed, onToggle }: DesktopSidebarProps) {
  return (
    <aside
      className={cn(
        "hidden md:flex flex-col h-full bg-sidebar border-r border-border",
        "dark:bg-surface/80 dark:backdrop-blur-xl",
        "transition-all duration-200 ease-in-out shrink-0",
        collapsed ? "w-[68px]" : "w-[252px]"
      )}
    >
      <SidebarContent collapsed={collapsed} onToggle={onToggle} />
    </aside>
  )
}

/* ------------------------------------------------------------------ */
/* Mobile Drawer                                                        */
/* ------------------------------------------------------------------ */

interface MobileDrawerProps {
  open: boolean
  onClose: () => void
}

export function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-full w-[280px] bg-sidebar border-r border-border",
          "dark:bg-surface/95 dark:backdrop-blur-xl",
          "transition-transform duration-200 ease-in-out md:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <SidebarContent collapsed={false} onClose={onClose} />
      </aside>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Mobile Top Bar                                                       */
/* ------------------------------------------------------------------ */

interface MobileTopBarProps {
  onMenuOpen: () => void
}

export function MobileTopBar({ onMenuOpen }: MobileTopBarProps) {
  const { activeView } = useUiStore()
  const currentNav = NAV_ITEMS.find((n) => n.id === activeView)

  return (
    <header className="md:hidden flex items-center h-14 px-4 border-b border-border bg-sidebar shrink-0 dark:bg-surface/80 dark:backdrop-blur-xl">
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuOpen}
        aria-label={NAV_LABELS.openMenu}
        className="mr-2 -ml-2"
      >
        <Menu className="size-5" />
      </Button>
      <BrandLockup />
      {currentNav && (
        <span className="ml-auto text-sm text-muted-foreground">
          {currentNav.label}
        </span>
      )}
    </header>
  )
}
