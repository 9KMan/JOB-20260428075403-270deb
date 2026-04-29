import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { rateLimit, schemas, jsonResponse, errorResponse } from '@/lib/api'

const rateLimiter = rateLimit({ max: 100, windowMs: 60000 })

export async function GET(req: NextRequest) {
  const rateLimitResult = await rateLimiter(req)
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429 }
    )
  }

  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const organizations = await db.organization.findMany({
      where: {
        members: {
          some: { userId: session.user.id },
        },
      },
      include: {
        _count: {
          select: { members: true, pipelines: true },
        },
      },
    })

    return jsonResponse(organizations)
  } catch (error) {
    console.error('Error fetching organizations:', error)
    return errorResponse('Failed to fetch organizations', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await req.json()
    const validated = schemas.createOrganization.parse(body)

    // Check slug uniqueness
    const existing = await db.organization.findUnique({
      where: { slug: validated.slug },
    })

    if (existing) {
      return errorResponse('Organization slug already exists', 409)
    }

    const organization = await db.organization.create({
      data: {
        name: validated.name,
        slug: validated.slug,
        ownerId: session.user.id,
      },
    })

    // Create default roles
    await db.role.createMany({
      data: [
        {
          name: 'Admin',
          permissions: ['org:read', 'org:write', 'member:read', 'member:write', 'pipeline:read', 'pipeline:write'],
          organizationId: organization.id,
          isSystem: true,
        },
        {
          name: 'Member',
          permissions: ['org:read', 'pipeline:read'],
          organizationId: organization.id,
          isSystem: true,
        },
      ],
    })

    // Add owner as member with Admin role
    const adminRole = await db.role.findFirst({
      where: { name: 'Admin', organizationId: organization.id },
    })

    await db.member.create({
      data: {
        userId: session.user.id,
        organizationId: organization.id,
        roleId: adminRole!.id,
        joinedAt: new Date(),
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: session.user.id,
        action: 'created organization',
        entityType: 'organization',
        entityId: organization.id,
      },
    })

    return jsonResponse(organization, 201)
  } catch (error) {
    console.error('Error creating organization:', error)
    return errorResponse('Failed to create organization', 500)
  }
}
