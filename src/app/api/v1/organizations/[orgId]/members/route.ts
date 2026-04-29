import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { rateLimit, schemas, jsonResponse, errorResponse } from '@/lib/api'

const rateLimiter = rateLimit({ max: 100, windowMs: 60000 })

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

    const members = await db.member.findMany({
      where: { organizationId: params.orgId },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        role: true,
      },
      orderBy: { joinedAt: 'desc' },
    })

    return jsonResponse(members)
  } catch (error) {
    console.error('Error fetching members:', error)
    return errorResponse('Failed to fetch members', 500)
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

    const body = await req.json()
    const validated = schemas.inviteMember.parse(body)

    // Check if user has permission
    const membership = await db.member.findUnique({
      where: {
        userId_organizationId: {
          userId: session.user.id,
          organizationId: params.orgId,
        },
      },
      include: { role: true },
    })

    if (!membership?.role.permissions.includes('member:write')) {
      return errorResponse('Forbidden', 403)
    }

    // Find user by email
    const userToInvite = await db.user.findUnique({
      where: { email: validated.email },
    })

    if (!userToInvite) {
      // In production, you would send an invite email
      return errorResponse('User not found', 404)
    }

    // Check if already a member
    const existingMember = await db.member.findUnique({
      where: {
        userId_organizationId: {
          userId: userToInvite.id,
          organizationId: params.orgId,
        },
      },
    })

    if (existingMember) {
      return errorResponse('User is already a member', 409)
    }

    // Create membership
    const member = await db.member.create({
      data: {
        userId: userToInvite.id,
        organizationId: params.orgId,
        roleId: validated.roleId,
      },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        role: true,
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: `invited ${userToInvite.email} as ${member.role.name}`,
        entityType: 'member',
        entityId: member.id,
      },
    })

    return jsonResponse(member, 201)
  } catch (error) {
    console.error('Error inviting member:', error)
    return errorResponse('Failed to invite member', 500)
  }
}
