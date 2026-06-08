"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Compass, FileEdit, Dna, User, LogOut } from "lucide-react"
import { logout } from "@/app/(auth)/actions"

const NAV_ITEMS = [
  { label: "Dashboard",        href: "/dashboard",  icon: LayoutDashboard },
  { label: "Grant Discovery",  href: "/grants",     icon: Compass },
  { label: "Proposals",        href: "/proposals",  icon: FileEdit },
  { label: "Researcher DNA",   href: "/index",      icon: Dna },
  { label: "Profile",          href: "/profile",    icon: User },
] as const

interface Props {
  userSlot?: React.ReactNode
  children: React.ReactNode
}

export default function DashboardLayout({ userSlot, children }: Props) {
  const pathname = usePathname()
  const currentLabel =
    NAV_ITEMS.find(item => pathname.startsWith(item.href))?.label ?? "GrantFlow"

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Sidebar ── */}
      <aside className="w-60 shrink-0 flex flex-col bg-zinc-950 border-r border-zinc-800">
        {/* Brand */}
        <div className="h-12 flex items-center gap-2 px-4 border-b border-zinc-800">
          <span className="font-mono text-accent text-base leading-none select-none">Σ</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-300">
            GrantFlow
          </span>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
            const active = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={[
                  "flex items-center gap-2.5 px-3 py-2 text-xs rounded-[3px] transition-colors",
                  active
                    ? "bg-accent/[.12] text-accent"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200",
                ].join(" ")}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                {label}
              </Link>
            )
          })}
        </nav>

        {/* User + logout */}
        <div className="p-2 border-t border-zinc-800">
          {userSlot}
          <form action={logout}>
            <button
              type="submit"
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 rounded-[3px] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar / breadcrumb */}
        <header className="h-12 shrink-0 flex items-center px-5 border-b border-border bg-background">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em]">GrantFlow</span>
            <span className="opacity-30">/</span>
            <span className="text-foreground font-medium">{currentLabel}</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
