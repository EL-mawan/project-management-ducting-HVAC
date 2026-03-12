import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { NextResponse } from 'next/server'
import { Permission, hasPermission, requirePermission } from './permissions'
import { UserRole } from '.prisma/client'

// Get current user session
export async function getCurrentUser() {
  const session = await getServerSession(authOptions)
  return session?.user || null
}

// Require authentication - throw error if not authenticated
export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}

// Require specific role
export async function requireRole(role: UserRole) {
  const user = await requireAuth()
  if (user.role !== role) {
    throw new Error('Forbidden: Insufficient role')
  }
  return user
}

// Require any of the specified roles
export async function requireAnyRole(roles: UserRole[]) {
  const user = await requireAuth()
  if (!roles.includes(user.role as UserRole)) {
    throw new Error('Forbidden: Insufficient role')
  }
  return user
}

// Require specific permission
export async function requirePermission(permission: Permission) {
  const user = await requireAuth()
  if (!hasPermission(user.role as UserRole, permission)) {
    throw new Error(`Forbidden: Missing permission ${permission}`)
  }
  return user
}

// Require any of the specified permissions
export async function requireAnyPermission(permissions: Permission[]) {
  const user = await requireAuth()
  const hasAny = permissions.some(p => hasPermission(user.role as UserRole, p))
  if (!hasAny) {
    throw new Error('Forbidden: Missing required permissions')
  }
  return user
}

// Helper to handle authentication errors in API routes
export function handleAuthError(error: unknown) {
  console.error('Auth error:', error)
  
  if (error instanceof Error) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    if (error.message.startsWith('Forbidden')) {
      return NextResponse.json(
        { error: error.message },
        { status: 403 }
      )
    }
  }
  
  return NextResponse.json(
    { error: 'Internal server error' },
    { status: 500 }
  )
}

// Wrapper for API route handlers with authentication
export function withAuth<T extends any[]>(
  handler: (user: { id: string; email: string; name: string; role: string }, ...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    try {
      const user = await requireAuth()
      return await handler(user, ...args)
    } catch (error) {
      return handleAuthError(error)
    }
  }
}

// Wrapper for API route handlers with permission check
export function withPermission<T extends any[]>(
  permission: Permission,
  handler: (user: { id: string; email: string; name: string; role: string }, ...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    try {
      const user = await requirePermission(permission)
      return await handler(user, ...args)
    } catch (error) {
      return handleAuthError(error)
    }
  }
}

// Wrapper for API route handlers with multiple permission options
export function withAnyPermission<T extends any[]>(
  permissions: Permission[],
  handler: (user: { id: string; email: string; name: string; role: string }, ...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    try {
      const user = await requireAnyPermission(permissions)
      return await handler(user, ...args)
    } catch (error) {
      return handleAuthError(error)
    }
  }
}

// Check if user is admin
export async function isAdmin() {
  const user = await getCurrentUser()
  return user?.role === 'ADMIN'
}

// Check if user is project manager
export async function isProjectManager() {
  const user = await getCurrentUser()
  return user?.role === 'PROJECT_MANAGER'
}

// Check if user is inspector
export async function isInspector() {
  const user = await getCurrentUser()
  return user?.role === 'INSPECTOR'
}
