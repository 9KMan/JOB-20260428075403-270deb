import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { DashboardHeader } from '@/components/dashboard/header'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    include: {
      memberships: {
        include: {
          organization: true,
          role: true,
        },
      },
    },
  })

  if (!user) {
    redirect('/login')
  }

  const currentMembership = user.memberships[0]
  const organization = currentMembership?.organization

  if (!organization) {
    redirect('/register')
  }

  return (
    <div className="flex min-h-screen">
      <DashboardSidebar
        organization={organization}
        user={{
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        }}
        userRole={currentMembership.role.name}
      />
      <div className="flex-1 flex flex-col">
        <DashboardHeader
          organization={organization}
          user={{
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
          }}
        />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  )
}
