'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Users,
  Settings,
  Key,
  Workflow,
  Building2,
} from 'lucide-react'
import type { Organization } from '@/types'

interface SidebarProps {
  organization: Organization
  user: {
    id: string
    name?: string | null
    email: string
    image?: string | null
  }
  userRole: string
}

export function DashboardSidebar({ organization, user, userRole }: SidebarProps) {
  const pathname = usePathname()

  const navigation = [
    {
      name: 'Dashboard',
      href: `/organizations/${organization.slug}`,
      icon: LayoutDashboard,
      current: pathname === `/organizations/${organization.slug}`,
    },
    {
      name: 'Members',
      href: `/organizations/${organization.slug}/members`,
      icon: Users,
      current: pathname.includes('/members'),
    },
    {
      name: 'AI Pipelines',
      href: `/organizations/${organization.slug}/pipelines`,
      icon: Workflow,
      current: pathname.includes('/pipelines'),
    },
    {
      name: 'API Keys',
      href: `/organizations/${organization.slug}/api-keys`,
      icon: Key,
      current: pathname.includes('/api-keys'),
    },
    {
      name: 'Settings',
      href: `/organizations/${organization.slug}/settings`,
      icon: Settings,
      current: pathname.includes('/settings'),
    },
  ]

  return (
    <aside className="hidden md:flex w-64 flex-col border-r bg-card">
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <Building2 className="h-6 w-6" />
          <span>{organization.name}</span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto p-4">
        <ul className="space-y-1">
          {navigation.map((item) => (
            <li key={item.name}>
              <Link
                href={item.href}
                className={cn(
                  item.current
                    ? 'bg-muted text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition'
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t p-4">
        <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
          <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
            {user.name?.[0] || user.email[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user.name || 'User'}</p>
            <p className="text-xs text-muted-foreground capitalize">{userRole}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
