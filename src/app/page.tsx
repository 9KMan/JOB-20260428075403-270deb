import Link from 'next/link'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export default async function HomePage() {
  const session = await auth()

  // If logged in, redirect to dashboard
  if (session?.user) {
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      include: {
        memberships: {
          include: {
            organization: true,
          },
          take: 1,
        },
      },
    })

    if (user?.memberships[0]?.organization) {
      redirect(`/organizations/${user.memberships[0].organization.slug}`)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center max-w-2xl">
        <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          NexusSaaS
        </h1>
        <p className="text-xl text-muted-foreground mb-8">
          Multi-Tenant AI-Powered SaaS Platform. Build production-ready features across
          authentication, organizations, dashboards, and AI workflows.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/register"
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="px-6 py-3 border border-border rounded-lg font-medium hover:bg-secondary transition"
          >
            Sign In
          </Link>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
        <div className="p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-2">Multi-Tenant SaaS</h3>
          <p className="text-sm text-muted-foreground">
            Organizations, roles, permissions, and secure API key management
          </p>
        </div>
        <div className="p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-2">AI Workflows</h3>
          <p className="text-sm text-muted-foreground">
            LLM integration, tool-calling, and automation pipelines
          </p>
        </div>
        <div className="p-6 rounded-lg border border-border">
          <h3 className="text-lg font-semibold mb-2">Modern Stack</h3>
          <p className="text-sm text-muted-foreground">
            Next.js 14, TypeScript, PostgreSQL, and AWS ready
          </p>
        </div>
      </div>
    </main>
  )
}
