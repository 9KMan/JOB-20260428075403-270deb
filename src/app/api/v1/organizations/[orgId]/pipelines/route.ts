import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { rateLimit, schemas, jsonResponse, errorResponse } from '@/lib/api'
import { executePipeline } from '@/lib/ai'

const rateLimiter = rateLimit({ max: 50, windowMs: 60000 })

export async function GET(
  req: NextRequest,
  { params }: { params: { orgId: string } }
) {
  const rateLimitResult = await rateLimiter(req)
  if (!rateLimitResult.success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    // Check membership
    const membership = await db.member.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: params.orgId,
        },
      },
    })

    if (!membership) {
      return errorResponse('Forbidden', 403)
    }

    const pipelines = await db.aIPipeline.findMany({
      where: { organizationId: params.orgId },
      orderBy: { createdAt: 'desc' },
    })

    return jsonResponse(pipelines)
  } catch (error) {
    console.error('Error fetching pipelines:', error)
    return errorResponse('Failed to fetch pipelines', 500)
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { orgId: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    // Check permission
    const membership = await db.member.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: params.orgId,
        },
      },
      include: { role: true },
    })

    if (!membership?.role.permissions.includes('pipeline:write')) {
      return errorResponse('Forbidden', 403)
    }

    const body = await req.json()
    const validated = schemas.createPipeline.parse(body)

    const pipeline = await db.aIPipeline.create({
      data: {
        name: validated.name,
        description: validated.description,
        trigger: validated.trigger,
        steps: validated.steps,
        organizationId: params.orgId,
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: 'created AI pipeline',
        entityType: 'pipeline',
        entityId: pipeline.id,
      },
    })

    return jsonResponse(pipeline, 201)
  } catch (error) {
    console.error('Error creating pipeline:', error)
    return errorResponse('Failed to create pipeline', 500)
  }
}
