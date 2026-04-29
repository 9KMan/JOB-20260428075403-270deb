import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { slugify } from '@/lib/utils'

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, organizationName } = await req.json()

    // Validate input
    if (!email || !password || !organizationName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    // Check if user exists
    const existingUser = await db.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 409 }
      )
    }

    // Create user with hashed password
    const passwordHash = await bcrypt.hash(password, 12)

    const user = await db.user.create({
      data: {
        email,
        name,
        passwordHash,
      },
    })

    // Create organization for user
    const slug = slugify(organizationName)
    const existingSlug = await db.organization.findUnique({
      where: { slug },
    })

    const finalSlug = existingSlug ? `${slug}-${Date.now()}` : slug

    const organization = await db.organization.create({
      data: {
        name: organizationName,
        slug: finalSlug,
        ownerId: user.id,
      },
    })

    // Create default roles for organization
    const ownerRole = await db.role.create({
      data: {
        name: 'Owner',
        permissions: [
          'org:read', 'org:write', 'org:delete',
          'member:read', 'member:write', 'member:delete',
          'role:read', 'role:write',
          'pipeline:read', 'pipeline:write', 'pipeline:execute',
          'api_key:read', 'api_key:write', 'api_key:delete',
          'settings:read', 'settings:write',
        ],
        organizationId: organization.id,
        isSystem: true,
      },
    })

    const memberRole = await db.role.create({
      data: {
        name: 'Member',
        permissions: ['org:read', 'member:read', 'pipeline:read'],
        organizationId: organization.id,
        isSystem: true,
      },
    })

    // Add owner as member
    await db.member.create({
      data: {
        userId: user.id,
        organizationId: organization.id,
        roleId: ownerRole.id,
        joinedAt: new Date(),
      },
    })

    // Log activity
    await db.activity.create({
      data: {
        userId: user.id,
        action: 'created account',
        entityType: 'user',
        entityId: user.id,
      },
    })

    return NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name },
      organization: { id: organization.id, slug: organization.slug },
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Failed to create account' },
      { status: 500 }
    )
  }
}
