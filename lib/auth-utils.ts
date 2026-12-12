import type { User } from '@/payload-types'
import type { Access, FieldAccess } from 'payload'

export function hasRole(
  user: User | null | undefined,
  role: string,
): boolean {
  if (!user) return false

  const currentUser = user as any
  const roles = currentUser.roles ?? currentUser.role

  if (!roles) return false

  if (Array.isArray(roles)) {
    return roles.includes(role)
  }

  return roles === role
}

export function isAdminUser(
  user: User | null | undefined,
): boolean {
  return hasRole(user, 'admin')
}

// برای Access در Payload
export const isAdmin: Access = ({ req }) => {
  return isAdminUser(req.user as User | null)
}

export const isAuthenticated: Access = ({ req: { user } }) =>
  !!user

export const isCustomer: FieldAccess = ({ req: { user } }) =>
  !!user

export const isDocumentOwner: Access = ({ req: { user } }) => {
  if (!user) return false

  if (isAdminUser(user as User)) return true

  return {
    customer: {
      equals: user.id,
    },
  }
}

export const adminOrPublishedStatus: Access = ({ req: { user } }) => {
  if (isAdminUser(user as User)) return true

  return {
    _status: {
      equals: 'published',
    },
  }
}

export const adminOnlyFieldAccess: FieldAccess = ({ req: { user } }) =>
  isAdminUser(user as User | null)
