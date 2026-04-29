import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Activity, Users, Zap, TrendingUp } from 'lucide-react'

export default async function DashboardPage() {
  const session = await auth()
  const userId = session?.user?.id

  // Fetch organization stats
  const [memberCount, pipelineCount, recentActivity] = await Promise.all([
    db.member.count({
      where: {
        organization: {
          ownerId: userId!,
        },
      },
    }),
    db.aIPipeline.count({
      where: {
        organization: {
          ownerId: userId!,
        },
      },
    }),
    db.activity.findMany({
      where: {
        user: {
          memberships: {
            some: {
              organization: {
                ownerId: userId!,
              },
            },
          },
        },
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            image: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ])

  const stats = [
    {
      title: 'Team Members',
      value: memberCount,
      description: 'Active in your organization',
      icon: Users,
    },
    {
      title: 'AI Pipelines',
      value: pipelineCount,
      description: 'Workflows configured',
      icon: Zap,
    },
    {
      title: 'API Calls',
      value: '1.2K',
      description: 'Last 7 days',
      icon: TrendingUp,
    },
    {
      title: 'Activity',
      value: recentActivity.length,
      description: 'Recent actions',
      icon: Activity,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your organization</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks for your organization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <QuickAction href="/members" title="Invite Team Member" description="Add a new member to your workspace" />
            <QuickAction href="/organizations/settings" title="Configure Settings" description="Update organization details" />
            <QuickAction href="/settings/api-keys" title="Generate API Key" description="Create keys for API access" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions in your organization</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activity</p>
            ) : (
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                      {activity.user.image ? (
                        <img
                          src={activity.user.image}
                          alt=""
                          className="h-8 w-8 rounded-full"
                        />
                      ) : (
                        <Users className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm">
                        <span className="font-medium">{activity.user.name || 'Unknown'}</span>{' '}
                        <span className="text-muted-foreground">{activity.action}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(activity.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function QuickAction({
  href,
  title,
  description,
}: {
  href: string
  title: string
  description: string
}) {
  return (
    <a
      href={href}
      className="block rounded-lg border p-3 hover:bg-muted transition"
    >
      <div className="font-medium">{title}</div>
      <div className="text-sm text-muted-foreground">{description}</div>
    </a>
  )
}
