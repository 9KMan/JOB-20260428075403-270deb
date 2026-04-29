import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Users } from 'lucide-react'

export default async function OrganizationPage({
  params,
}: {
  params: { slug: string }
}) {
  const session = await auth()
  const userId = session?.user?.id

  const organization = await db.organization.findUnique({
    where: { slug: params.slug },
    include: {
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
          role: true,
        },
      },
      _count: { select: { pipelines: true, apiKeys: true } },
    },
  })

  if (!organization) {
    redirect('/')
  }

  // Check if user is a member
  const isMember = organization.members.some((m) => m.user.id === userId)
  if (!isMember) {
    redirect('/')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{organization.name}</h1>
          <p className="text-muted-foreground">Manage your organization</p>
        </div>
        <Button asChild>
          <a href={`/organizations/${organization.slug}/members`}>
            <Plus className="mr-2 h-4 w-4" />
            Invite Member
          </a>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Team Members</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{organization.members.length}</div>
            <p className="text-xs text-muted-foreground">Active members</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">AI Pipelines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{organization._count.pipelines}</div>
            <p className="text-xs text-muted-foreground">Configured workflows</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">API Keys</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{organization._count.apiKeys}</div>
            <p className="text-xs text-muted-foreground">Active keys</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Members</CardTitle>
          <CardDescription>Latest members joined this organization</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {organization.members.slice(0, 5).map((member) => (
              <div key={member.id} className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                  {member.user.image ? (
                    <img src={member.user.image} alt="" className="h-8 w-8 rounded-full" />
                  ) : (
                    <span className="text-xs font-medium">{member.user.name?.[0] || '?'}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{member.user.name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground truncate">{member.user.email}</p>
                </div>
                <span className="text-xs bg-muted px-2 py-1 rounded">{member.role.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
