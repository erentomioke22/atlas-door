'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import { getServerSession } from '@/lib/get-session'

type SyncResult = {
  removed: number
  reduced: number
  totalItems: number
}

function getRelationID(value: any): string | null {
  if (value == null) return null

  if (typeof value === 'object') {
    return value.id == null ? null : String(value.id)
  }

  return String(value)
}

function getStock(value: unknown): number | null {
  // موجودی تعریف‌نشده یعنی نامحدود
  if (value === null || value === undefined || value === '') {
    return null
  }

  const stock = Number(value)

  if (!Number.isFinite(stock) || stock < 0) {
    return 0
  }

  return Math.floor(stock)
}

export async function verifyCartOwnership(
  cartID: number,
): Promise<boolean> {
  if (!Number.isSafeInteger(cartID) || cartID <= 0) {
    return false
  }

  const session = await getServerSession()

  if (!session?.user?.email) {
    return false
  }

  const payload = await getPayload({ config })

  const users = await payload.find({
    collection: 'users',
    where: {
      email: {
        equals: session.user.email,
      },
    },
    limit: 1,
    overrideAccess: true,
  })

  const user = users.docs[0]

  if (!user) {
    return false
  }

  try {
    const cart = await payload.findByID({
      collection: 'carts',
      id: cartID,
      depth: 0,
      overrideAccess: true,
    })

    const customerID = getRelationID(cart.customer)

    return customerID === String(user.id)
  } catch (error) {
    console.error('Cart ownership verification failed:', error)
    return false
  }
}

export async function syncCartInventory(
  cartID: number,
): Promise<SyncResult> {
  if (!Number.isSafeInteger(cartID) || cartID <= 0) {
    throw new Error('شناسه سبد خرید معتبر نیست.')
  }

  const session = await getServerSession()

  if (!session?.user?.email) {
    throw new Error('برای بررسی موجودی باید وارد حساب شوید.')
  }

  const payload = await getPayload({ config })

  const users = await payload.find({
    collection: 'users',
    where: {
      email: {
        equals: session.user.email,
      },
    },
    limit: 1,
    overrideAccess: true,
  })

  const user = users.docs[0]

  if (!user) {
    throw new Error('کاربر پیدا نشد.')
  }

  const cart = await payload.findByID({
    collection: 'carts',
    id: cartID,
    depth: 0,
    overrideAccess: true,
  })

  const customerID = getRelationID(cart.customer)

  if (
    !customerID ||
    customerID !== String(user.id)
  ) {
    throw new Error('این سبد خرید متعلق به شما نیست.')
  }

  const items = cart.items ?? []

  const nextItems: any[] = []

  let removed = 0
  let reduced = 0

  for (const item of items) {
    const productID = getRelationID(item.product)
    const variantID = getRelationID(item.variant)

    const quantity = Number(item.quantity)

    if (
      !productID ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      removed++
      continue
    }

    let stock: number | null = null
    let itemExists = true

    try {
      if (variantID) {
        const variant = await payload.findByID({
          collection: 'variants',
          id: variantID,
          depth: 0,
          overrideAccess: true,
        })

        const variantProductID = getRelationID(variant.product)

        // واریانت باید متعلق به همین محصول باشد.
        if (variantProductID !== productID) {
          itemExists = false
        } else {
          stock = getStock(variant.inventory)
        }
      } else {
        const product = await payload.findByID({
          collection: 'products',
          id: productID,
          depth: 0,
          overrideAccess: true,
        })

        stock = getStock(product.inventory)
      }
    } catch {
      itemExists = false
    }

    if (!itemExists) {
      removed++
      continue
    }

    // موجودی صفر: حذف از سبد
    if (stock === 0) {
      removed++
      continue
    }

    // موجودی نامحدود: تعداد را دست‌کاری نکن
    if (stock === null) {
      nextItems.push({
        ...item,
        product: productID,
        variant: variantID ?? undefined,
        quantity,
      })

      continue
    }

// موجودی محدود: اصلاح تعداد سبد خرید
if (quantity > stock) {
  reduced++

  nextItems.push({
    ...item,
    quantity: stock,
  })

  continue
}

    nextItems.push({
      ...item,
      product: productID,
      variant: variantID ?? undefined,
      quantity,
    })
  }

  if (removed > 0 || reduced > 0) {
    await payload.update({
      collection: 'carts',
      id: cartID,
      data: {
        items: nextItems,
      } as any,
      overrideAccess: true,
    })
  }

  return {
    removed,
    reduced,
    totalItems: nextItems.length,
  }
}