import { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
    } & DefaultSession['user']
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
  }
}

// Organization types
export interface Organization {
  id: string
  name: string
  slug: string
  logo?: string | null
  ownerId: string
  createdAt: Date
  updatedAt: Date
}

export interface Member {
  id: string
  userId: string
  organizationId: string
  roleId: string
  invitedAt: Date
  joinedAt?: Date | null
  user: {
    id: string
    name?: string | null
    email: string
    image?: string | null
  }
  role: Role
}

export interface Role {
  id: string
  name: string
  permissions: Permission[]
  organizationId?: string | null
  isSystem: boolean
}

export type Permission =
  | 'org:read'
  | 'org:write'
  | 'org:delete'
  | 'member:read'
  | 'member:write'
  | 'member:delete'
  | 'role:read'
  | 'role:write'
  | 'pipeline:read'
  | 'pipeline:write'
  | 'pipeline:execute'
  | 'api_key:read'
  | 'api_key:write'
  | 'api_key:delete'
  | 'settings:read'
  | 'settings:write'

// Pipeline types
export interface PipelineTrigger {
  type: 'manual' | 'scheduled' | 'webhook'
  config?: Record<string, unknown>
}

export interface PipelineStepConfig {
  model?: string
  messages?: Array<{ role: string; content: string }>
  tool?: string
  toolInput?: Record<string, unknown>
}

export interface PipelineStep {
  id: string
  type: 'llm' | 'tool'
  config: PipelineStepConfig
}

export interface Pipeline {
  id: string
  name: string
  description?: string | null
  trigger: PipelineTrigger
  steps: PipelineStep[]
  organizationId: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

// API response types
export interface ApiResponse<T = unknown> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// Activity types
export interface Activity {
  id: string
  userId: string
  action: string
  entityType: string
  entityId?: string | null
  metadata?: Record<string, unknown> | null
  createdAt: Date
  user: {
    id: string
    name?: string | null
    email: string
    image?: string | null
  }
}
