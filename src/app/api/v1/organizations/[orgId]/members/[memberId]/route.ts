import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { rateLimit, schemas, jsonResponse, errorResponse } from '@/lib/api'

const rateLimiter = rateLimit({ max: 100, windowMs: 60000 })

export async function DELETE(
  req: NextRequest,
  { params }: { params: { orgId: string; memberId: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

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

    if (!membership?.role.permissions.includes('member:delete')) {
      return errorResponse('Forbidden', 403)
    }

    const member = await db.member.findUnique({
      where: { id: params.memberId },
      include: { organization: true },
    })

    if (!member) {
      return errorResponse('Member not found', 404)
    }

    // Can't remove owner
    if (member.organization.ownerId === member.userId) {
      return errorResponse('Cannot remove organization owner', 400)
    }

    await db.member.delete({
      where: { id: params.memberId },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: 'removed a member',
        entityType: 'member',
        entityId: params.memberId,
      },
    })

    return jsonResponse({ message: 'Member removed' })
  } catch (error) {
    console.error('Error removing member:', error)
    return errorResponse('Failed to remove member', 500)
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { orgId: string; memberId: string } }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await req.json()
    const validated = schemas.updateMember.parse(body)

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

    const member = await db.member.update({
      where: { id: params.memberId },
      data: { roleId: validated.roleId },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        role: true,
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: `updated member role to ${member.role.name}`,
        entityType: 'member',
        entityId: params.memberId,
      },
    })

    return jsonResponse(member)
  } catch (error) {
    console.error('Error updating member:', error)
    return errorResponse('Failed to update member', 500)
  }
}
