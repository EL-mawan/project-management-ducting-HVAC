'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useSession, signIn, signOut } from 'next-auth/react'
import { Permission, hasPermission, hasAnyPermission, hasAllPermissions } from '@/lib/permissions'
import { UserRole } from '.prisma/client'

interface AuthContextType {
  user: {
    id: string
    email: string
    name: string
    role: string
  } | null
  isLoading: boolean
  isAuthenticated: boolean
  role: UserRole | null
  hasPermission: (permission: Permission) => boolean
  hasAnyPermission: (permissions: Permission[]) => boolean
  hasAllPermissions: (permissions: Permission[]) => boolean
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  can: (resource: string, action: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(status === 'loading')
  }, [status])

  const user = session?.user || null
  const role = user?.role as UserRole | null
  const isAuthenticated = !!user

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })
      return !!result?.ok
    } catch (error) {
      console.error('Login error:', error)
      return false
    }
  }

  const logout = async () => {
    await signOut()
  }

  const checkPermission = (permission: Permission): boolean => {
    if (!role) return false
    return hasPermission(role, permission)
  }

  const checkAnyPermission = (permissions: Permission[]): boolean => {
    if (!role) return false
    return hasAnyPermission(role, permissions)
  }

  const checkAllPermissions = (permissions: Permission[]): boolean => {
    if (!role) return false
    return hasAllPermissions(role, permissions)
  }

  const canPerformAction = (resource: string, action: string): boolean => {
    if (!role) return false
    const permission = `${resource}:${action}` as Permission
    return hasPermission(role, permission)
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated,
    role,
    hasPermission: checkPermission,
    hasAnyPermission: checkAnyPermission,
    hasAllPermissions: checkAllPermissions,
    login,
    logout,
    can: canPerformAction,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Higher-order component for route protection
export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  requiredPermissions: Permission[] = []
) {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated, hasAnyPermission, isLoading } = useAuth()

    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      )
    }

    if (!isAuthenticated) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Authentication Required</h1>
            <p className="text-gray-600">Please log in to access this page.</p>
          </div>
        </div>
      )
    }

    if (requiredPermissions.length > 0 && !hasAnyPermission(requiredPermissions)) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
            <p className="text-gray-600">You don't have permission to access this page.</p>
          </div>
        </div>
      )
    }

    return <Component {...props} />
  }
}
