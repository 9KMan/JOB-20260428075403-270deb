import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { rateLimit, schemas, jsonResponse, errorResponse } from '@/lib/api'

const rateLimiter = rateLimit({ max: 100, windowMs: 60000 })

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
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

    const organization = await db.organization.findUnique({
      where: { id: params.id },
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
      return errorResponse('Organization not found', 404)
    }

    // Check if user is a member
    const isMember = organization.members.some(
      (m) => m.user.id === session.user.id
    )

    if (!isMember) {
      return errorResponse('Forbidden', 403)
    }

    return jsonResponse(organization)
  } catch (error) {
    console.error('Error fetching organization:', error)
    return errorResponse('Failed to fetch organization', 500)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await req.json()
    const validated = schemas.updateOrganization.parse(body)

    const organization = await db.organization.findUnique({
      where: { id: params.id },
    })

    if (!organization) {
      return errorResponse('Organization not found', 404)
    }

    // Only owner can update
    if (organization.ownerId !== session.user.id) {
      return errorResponse('Only owner can update organization', 403)
    }

    const updated = await db.organization.update({
      where: { id: params.id },
      data: {
        name: validated.name,
        logo: validated.logo,
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: 'updated organization settings',
        entityType: 'organization',
        entityId: organization.id,
      },
    })

    return jsonResponse(updated)
  } catch (error) {
    console.error('Error updating organization:', error)
    return errorResponse('Failed to update organization', 500)
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const organization = await db.organization.findUnique({
      where: { id: params.id },
    })

    if (!organization) {
      return errorResponse('Organization not found', 404)
    }

    // Only owner can delete
    if (organization.ownerId !== session.user.id) {
      return errorResponse('Only owner can delete organization', 403)
    }

    await db.organization.delete({
      where: { id: params.id },
    })

    return jsonResponse({ message: 'Organization deleted' })
  } catch (error) {
    console.error('Error deleting organization:', error)
    return errorResponse('Failed to delete organization', 500)
  }
}
