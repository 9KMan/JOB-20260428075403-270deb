import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { schemas, jsonResponse, errorResponse } from '@/lib/api'
import { executePipeline } from '@/lib/ai'

export async function POST(
  req: NextRequest,
  { params }: { params: { pipelineId: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const pipeline = await db.aIPipeline.findUnique({
      where: { id: params.pipelineId },
      include: { organization: true },
    })

    if (!pipeline) {
      return errorResponse('Pipeline not found', 404)
    }

    // Check membership
    const membership = await db.member.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: pipeline.organizationId,
        },
      },
      include: { role: true },
    })

    if (!membership?.role.permissions.includes('pipeline:execute')) {
      return errorResponse('Forbidden', 403)
    }

    const body = await req.json()
    const validated = schemas.runPipeline.parse(body)

    const result = await executePipeline(
      pipeline.id,
      validated.input,
      pipeline.organizationId
    )

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: 'executed AI pipeline',
        entityType: 'pipeline',
        entityId: pipeline.id,
        metadata: { input: validated.input },
      },
    })

    return jsonResponse(result)
  } catch (error) {
    console.error('Error executing pipeline:', error)
    return errorResponse('Failed to execute pipeline', 500)
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: { pipelineId: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const pipeline = await db.aIPipeline.findUnique({
      where: { id: params.pipelineId },
    })

    if (!pipeline) {
      return errorResponse('Pipeline not found', 404)
    }

    // Check membership
    const membership = await db.member.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: pipeline.organizationId,
        },
      },
    })

    if (!membership) {
      return errorResponse('Forbidden', 403)
    }

    // Get recent runs
    const runs = await db.pipelineRun.findMany({
      where: { pipelineId: pipeline.id },
      orderBy: { startedAt: 'desc' },
      take: 10,
    })

    return jsonResponse({ pipeline, runs })
  } catch (error) {
    console.error('Error fetching pipeline:', error)
    return errorResponse('Failed to fetch pipeline', 500)
  }
}
