import type { Invoice, User } from '@/payload-types'
import { getServerSession } from '@/lib/get-session'
import { getPayload } from '@/lib/payload'
import { isAdminUser } from '@/lib/auth-utils'

export function canAccessInvoice(
  invoice: Invoice,
  userId: string,
  admin = false,
): boolean {
  if (admin) return true

  const createdBy = invoice.createdBy

  const ownerId =
    typeof createdBy === 'object' && createdBy !== null
      ? String(createdBy.id)
      : String(createdBy ?? '')

  return ownerId === userId
}

export function isInvoiceAdmin(user: User): boolean {
  return isAdminUser(user)
}

export function getInvoiceAccessWhere(
  userId: string,
  admin: boolean,
) {
  if (admin) return undefined

  return {
    createdBy: {
      equals: userId,
    },
  }
}

export async function getInvoiceAccessContext() {
  const session = await getServerSession()

  if (!session?.user?.id) return null

  const payload = await getPayload()

  const user = await payload.findByID({
    collection: 'users',
    id: session.user.id,
    depth: 0,
    overrideAccess: true,
  })

  if (!user) return null

  return {
    payload,
    user,
    userId: String(user.id),
    isAdmin: isAdminUser(user as User),
  }
}