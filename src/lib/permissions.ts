import { UserRole } from '.prisma/client'

// Define all available permissions
export enum Permission {
  // Project permissions
  PROJECT_VIEW = 'project:view',
  PROJECT_CREATE = 'project:create',
  PROJECT_EDIT = 'project:edit',
  PROJECT_DELETE = 'project:delete',
  
  // Ducting permissions
  DUCTING_VIEW = 'ducting:view',
  DUCTING_CREATE = 'ducting:create',
  DUCTING_EDIT = 'ducting:edit',
  DUCTING_DELETE = 'ducting:delete',
  
  // Welding permissions
  WELDING_VIEW = 'welding:view',
  WELDING_CREATE = 'welding:create',
  WELDING_EDIT = 'welding:edit',
  WELDING_DELETE = 'welding:delete',
  
  // Inspection permissions
  INSPECTION_VIEW = 'inspection:view',
  INSPECTION_CREATE = 'inspection:create',
  INSPECTION_EDIT = 'inspection:edit',
  INSPECTION_DELETE = 'inspection:delete',
  INSPECTION_PERFORM = 'inspection:perform',
  
  // NCR permissions
  NCR_VIEW = 'ncr:view',
  NCR_CREATE = 'ncr:create',
  NCR_EDIT = 'ncr:edit',
  NCR_DELETE = 'ncr:delete',
  NCR_CLOSE = 'ncr:close',
  
  // Document permissions
  DOCUMENT_VIEW = 'document:view',
  DOCUMENT_UPLOAD = 'document:upload',
  DOCUMENT_DELETE = 'document:delete',
  
  // Dashboard permissions
  DASHBOARD_VIEW = 'dashboard:view',
  PROGRESS_VIEW = 'progress:view',
  REPORTS_VIEW = 'reports:view',
  REPORTS_GENERATE = 'reports:generate',
  
  // Admin permissions
  USER_MANAGE = 'user:manage',
  SETTINGS_MANAGE = 'settings:manage',
}

// Role-based permission mapping
export const rolePermissions: Record<UserRole, Permission[]> = {
  ADMIN: [
    // Admin has all permissions
    Permission.PROJECT_VIEW, Permission.PROJECT_CREATE, Permission.PROJECT_EDIT, Permission.PROJECT_DELETE,
    Permission.DUCTING_VIEW, Permission.DUCTING_CREATE, Permission.DUCTING_EDIT, Permission.DUCTING_DELETE,
    Permission.WELDING_VIEW, Permission.WELDING_CREATE, Permission.WELDING_EDIT, Permission.WELDING_DELETE,
    Permission.INSPECTION_VIEW, Permission.INSPECTION_CREATE, Permission.INSPECTION_EDIT, Permission.INSPECTION_DELETE, Permission.INSPECTION_PERFORM,
    Permission.NCR_VIEW, Permission.NCR_CREATE, Permission.NCR_EDIT, Permission.NCR_DELETE, Permission.NCR_CLOSE,
    Permission.DOCUMENT_VIEW, Permission.DOCUMENT_UPLOAD, Permission.DOCUMENT_DELETE,
    Permission.DASHBOARD_VIEW, Permission.PROGRESS_VIEW, Permission.REPORTS_VIEW, Permission.REPORTS_GENERATE,
    Permission.USER_MANAGE, Permission.SETTINGS_MANAGE,
  ],
  
  PROJECT_MANAGER: [
    Permission.PROJECT_VIEW, Permission.PROJECT_CREATE, Permission.PROJECT_EDIT,
    Permission.DUCTING_VIEW, Permission.DUCTING_CREATE, Permission.DUCTING_EDIT, Permission.DUCTING_DELETE,
    Permission.WELDING_VIEW, Permission.WELDING_CREATE, Permission.WELDING_EDIT, Permission.WELDING_DELETE,
    Permission.INSPECTION_VIEW, Permission.INSPECTION_CREATE, Permission.INSPECTION_EDIT, Permission.INSPECTION_DELETE,
    Permission.NCR_VIEW, Permission.NCR_CREATE, Permission.NCR_EDIT, Permission.NCR_CLOSE,
    Permission.DOCUMENT_VIEW, Permission.DOCUMENT_UPLOAD, Permission.DOCUMENT_DELETE,
    Permission.DASHBOARD_VIEW, Permission.PROGRESS_VIEW, Permission.REPORTS_VIEW, Permission.REPORTS_GENERATE,
  ],
  
  INSPECTOR: [
    Permission.PROJECT_VIEW,
    Permission.DUCTING_VIEW,
    Permission.WELDING_VIEW,
    Permission.INSPECTION_VIEW, Permission.INSPECTION_CREATE, Permission.INSPECTION_EDIT, Permission.INSPECTION_PERFORM,
    Permission.NCR_VIEW, Permission.NCR_CREATE, Permission.NCR_EDIT,
    Permission.DOCUMENT_VIEW, Permission.DOCUMENT_UPLOAD,
    Permission.DASHBOARD_VIEW, Permission.PROGRESS_VIEW, Permission.REPORTS_VIEW,
  ],
  
  FABRICATOR: [
    Permission.PROJECT_VIEW,
    Permission.DUCTING_VIEW, Permission.DUCTING_CREATE, Permission.DUCTING_EDIT,
    Permission.WELDING_VIEW, Permission.WELDING_CREATE, Permission.WELDING_EDIT,
    Permission.INSPECTION_VIEW,
    Permission.NCR_VIEW,
    Permission.DOCUMENT_VIEW, Permission.DOCUMENT_UPLOAD,
    Permission.DASHBOARD_VIEW, Permission.PROGRESS_VIEW,
  ],
  
  INSTALLER: [
    Permission.PROJECT_VIEW,
    Permission.DUCTING_VIEW, Permission.DUCTING_EDIT,
    Permission.WELDING_VIEW, Permission.WELDING_EDIT,
    Permission.INSPECTION_VIEW,
    Permission.NCR_VIEW,
    Permission.DOCUMENT_VIEW, Permission.DOCUMENT_UPLOAD,
    Permission.DASHBOARD_VIEW, Permission.PROGRESS_VIEW,
  ],
  
  VIEWER: [
    Permission.PROJECT_VIEW,
    Permission.DUCTING_VIEW,
    Permission.WELDING_VIEW,
    Permission.INSPECTION_VIEW,
    Permission.NCR_VIEW,
    Permission.DOCUMENT_VIEW,
    Permission.DASHBOARD_VIEW, Permission.PROGRESS_VIEW, Permission.REPORTS_VIEW,
  ],
}

// Check if a user has a specific permission
export function hasPermission(userRole: UserRole, permission: Permission): boolean {
  const permissions = rolePermissions[userRole] || []
  return permissions.includes(permission)
}

// Check if a user has any of the specified permissions
export function hasAnyPermission(userRole: UserRole, permissions: Permission[]): boolean {
  return permissions.some(permission => hasPermission(userRole, permission))
}

// Check if a user has all of the specified permissions
export function hasAllPermissions(userRole: UserRole, permissions: Permission[]): boolean {
  return permissions.every(permission => hasPermission(userRole, permission))
}

// Get all permissions for a role
export function getRolePermissions(userRole: UserRole): Permission[] {
  return rolePermissions[userRole] || []
}

// Check if a role can perform a specific action on a resource
export function canPerformAction(
  userRole: UserRole,
  resource: string,
  action: string
): boolean {
  const permission = `${resource}:${action}` as Permission
  return hasPermission(userRole, permission)
}

// Middleware helper to check permissions
export function requirePermission(permission: Permission) {
  return (userRole: UserRole) => {
    if (!hasPermission(userRole, permission)) {
      throw new Error(`Permission denied: ${permission}`)
    }
  }
}

// API route protection helper
export function protectRoute(requiredPermissions: Permission[]) {
  return (userRole: UserRole) => {
    if (!hasAnyPermission(userRole, requiredPermissions)) {
      throw new Error('Access denied: Insufficient permissions')
    }
  }
}
