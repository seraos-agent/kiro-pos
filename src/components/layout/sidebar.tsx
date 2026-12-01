"use client"

import { useUiStore, type ActiveView, type Theme, type BusinessPreset } from "@/store/ui-store"
import { cn } from "@/lib/utils"
import {
  ShoppingCart,
  ScrollText,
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

const VIEW_ITEMS: Record<ActiveView, NavItem> = {
  pos:      { id: "pos",      label: NAV_LABELS.posRegister,  icon: <ShoppingCart size={20} /> },
  shift:    { id: "shift",    label: NAV_LABELS.shiftReports, icon: <ScrollText size={20} /> },
  chat:     { id: "chat",     label: NAV_LABELS.kiroChat,     icon: <KiroGhostIcon className="size-5" /> },
  settings: { id: "settings", label: NAV_LABELS.settings,     icon: <Settings size={20} /> },
}

/** Page rows in the main list, top to bottom. Settings lives in the bottom group. */
const MAIN_VIEWS: readonly ActiveView[] = ["pos", "shift", "chat"]

const PRESET_META: Record<BusinessPreset, { label: string; icon: React.ReactNode }> = {
  fnb:    { label: NAV_LABELS.presetFnb,    icon: <Coffee size={18} /> },
  retail: { label: NAV_LABELS.presetRetail, icon: <ShoppingBag size={18} /> },
}

const THEME_META: Record<Theme, { label: string; icon: React.ReactNode }> = {
  light:    { label: NAV_LABELS.themeLight,    icon: <Sun size={18} /> },
  dark:     { label: NAV_LABELS.themeDark,     icon: <Moon size={18} /> },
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

  const selectView = (view: ActiveView): void => {
    setActiveView(view)
    onClose?.()
  }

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
            className="group flex h-10 w-12 items-center justify-center rounded-lg text-accent hover:bg-surface-alt transition-colors"
            aria-label={NAV_LABELS.expandSidebar}
            title={NAV_LABELS.expandSidebar}
          >
            <KiroMascot className="h-auto w-11 group-hover:hidden" />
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

      {/* Pages: where the cashier works */}
      <nav className="flex-1 py-3 overflow-y-auto">
        <ul className="space-y-0.5 px-2">
          {MAIN_VIEWS.map((view) => (
            <li key={view}>
              <ViewRow item={VIEW_ITEMS[view]} activeView={activeView} collapsed={collapsed} onSelect={selectView} />
            </li>
          ))}
        </ul>
      </nav>

      {/* Theme toggle: at the bottom, above the divider */}
      <div className="shrink-0 px-2 pb-2">
        <ActionRow
          icon={THEME_META[theme].icon}
          label={THEME_META[theme].label}
          title={`${NAV_LABELS.themePrefix}: ${THEME_META[theme].label}`}
          collapsed={collapsed}
          onClick={cycleTheme}
        />
      </div>

      {/* Below the divider: preset toggle (smaller, dimmer), then the Settings page */}
      <div className="shrink-0 space-y-0.5 border-t border-border p-2">
        <ActionRow
          icon={PRESET_META[preset].icon}
          label={PRESET_META[preset].label}
          title={`${NAV_LABELS.presetPrefix}: ${PRESET_META[preset].label}`}
          collapsed={collapsed}
          onClick={togglePreset}
        />
        <ViewRow item={VIEW_ITEMS.settings} activeView={activeView} collapsed={collapsed} onSelect={selectView} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Sidebar rows                                                         */
/* ------------------------------------------------------------------ */

const ROW_BASE =
  "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"

interface ViewRowProps {
  item: NavItem
  activeView: ActiveView
  collapsed: boolean
  onSelect: (view: ActiveView) => void
}

/** Navigates to a view. Highlighted while that view is open. */
function ViewRow({ item, activeView, collapsed, onSelect }: ViewRowProps) {
  const isActive = activeView === item.id
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className={cn(
        ROW_BASE,
        isActive
          ? "bg-surface-alt text-accent dark:bg-accent dark:text-accent-fg dark:shadow-[0_0_18px_rgba(124,92,255,0.45)]"
          : "text-muted-foreground hover:bg-surface-alt hover:text-foreground",
        collapsed && "justify-center px-2"
      )}
      title={collapsed ? item.label : undefined}
      aria-current={isActive ? "page" : undefined}
    >
      <span className="shrink-0">{item.icon}</span>
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  )
}

interface ActionRowProps {
  icon: React.ReactNode
  label: string
  title: string
  collapsed: boolean
  onClick: () => void
}

/**
 * Toggles a setting in place (preset or theme). Shows the current value; never "active".
 * Smaller and dimmer than page rows so it does not read as a page.
 */
function ActionRow({ icon, label, title, collapsed, onClick }: ActionRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
        "text-muted-foreground/80 hover:bg-surface-alt hover:text-foreground",
        collapsed && "justify-center px-2"
      )}
      title={title}
      aria-label={title}
    >
      <span className="shrink-0">{icon}</span>
      {!collapsed && <span className="truncate">{label}</span>}
    </button>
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
        "dark:bg-surface/20 dark:backdrop-blur-sm dark:backdrop-saturate-150 dark:border-white/10 dark:shadow-[inset_-1px_0_0_rgba(255,255,255,0.05),4px_0_24px_rgba(0,0,0,0.25)]",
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
          "dark:bg-surface/40 dark:backdrop-blur-sm dark:backdrop-saturate-150 dark:border-white/10",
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
  const currentNav = VIEW_ITEMS[activeView]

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
        <span className="ml-auto min-w-0 truncate pl-3 text-sm text-muted-foreground">
          {currentNav.label}
        </span>
      )}
    </header>
  )
}
