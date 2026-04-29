import { z } from 'zod'

// Rate limiting
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(options: { max: number; windowMs: number }) {
  return async (req: Request): Promise<{ success: boolean; remaining: number; resetAt: number }> => {
    const ip = req.headers.get('x-forwarded-for') || 'anonymous'
    const now = Date.now()
    const key = `rate_limit:${ip}`

    const current = rateLimitStore.get(key)

    if (!current || now > current.resetAt) {
      rateLimitStore.set(key, { count: 1, resetAt: now + options.windowMs })
      return { success: true, remaining: options.max - 1, resetAt: now + options.windowMs }
    }

    if (current.count >= options.max) {
      return { success: false, remaining: 0, resetAt: current.resetAt }
    }

    current.count++
    return { success: true, remaining: options.max - current.count, resetAt: current.resetAt }
  }
}

// Request validation
export const schemas = {
  createOrganization: z.object({
    name: z.string().min(1).max(100),
    slug: z.string().min(1).max(50).regex(/^[a-z0-9-]+$/),
  }),

  updateOrganization: z.object({
    name: z.string().min(1).max(100).optional(),
    logo: z.string().url().optional().nullable(),
  }),

  inviteMember: z.object({
    email: z.string().email(),
    roleId: z.string().uuid(),
  }),

  updateMember: z.object({
    roleId: z.string().uuid(),
  }),

  createPipeline: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    trigger: z.object({
      type: z.enum(['manual', 'scheduled', 'webhook']),
      config: z.record(z.unknown()).optional(),
    }),
    steps: z.array(
      z.object({
        id: z.string(),
        type: z.enum(['llm', 'tool']),
        config: z.object({
          model: z.string().optional(),
          messages: z.array(z.object({ role: z.string(), content: z.string() })).optional(),
          tool: z.string().optional(),
          toolInput: z.record(z.unknown()).optional(),
        }),
      })
    ),
  }),

  runPipeline: z.object({
    input: z.record(z.unknown()),
  }),
}

// API response helpers
export function jsonResponse<T>(data: T, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status)
}

// Auth header parsing
export function getAuthToken(req: Request): string | null {
  const authHeader = req.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  return authHeader.slice(7)
}

// API key validation
export async function validateApiKey(key: string) {
  const { db } = await import('@/lib/db')
  const { hashApiKey } = await import('@/lib/utils')
  const keyHash = hashApiKey(key)

  const apiKey = await db.apiKey.findUnique({
    where: { keyHash },
    include: { organization: true },
  })

  if (!apiKey) return null
  if (apiKey.expiresAt && apiKey.expiresAt < new Date()) return null

  // Update last used
  await db.apiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  })

  return apiKey
}
