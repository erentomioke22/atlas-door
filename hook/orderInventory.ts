import type { CollectionBeforeChangeHook } from 'payload'


export const orderStatusOptions = [
  { label: 'در حال پردازش', value: 'processing' },
  { label: 'ارسال شده', value: 'shipped' },
  { label: 'تحویل داده شده', value: 'completed' },
  { label: 'لغو شده', value: 'cancelled' },
  { label: 'مرجوع شده', value: 'returned' },
  { label: 'بازپرداخت شده', value: 'refunded' },
  { label: 'تأیید شده', value: 'confirmed' },
]


type Ref = number | string | { id: number | string } | null | undefined

type StockItem = {
  product?: Ref
  variant?: Ref
  quantity?: number | null
}

const GOODS_OUT = new Set(['shipped', 'completed'])

// وضعیت‌هایی که یعنی سفارش دوباره فعال است و موجودی باید کم شده باشد.
const ACTIVE = new Set(['processing', 'confirmed', 'shipped', 'completed'])

const refID = (value: Ref): number | string | null => {
  const id = value && typeof value === 'object' ? value.id : value
  return id ?? null
}

function shouldRestock(prev: string, next: string): boolean {
  if (next === 'returned') return true

  if (next === 'cancelled' || next === 'refunded') {
    return !GOODS_OUT.has(prev)
  }

  return false
}

export const syncOrderInventory: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (operation !== 'update' || !originalDoc) return data

  const prev = String(originalDoc.status ?? '')
  const next = String(data.status ?? prev)

  if (next === prev) return data

  const alreadyRestored = Boolean(originalDoc.inventoryRestored)

  let direction: 1 | -1 | 0 = 0

  if (!alreadyRestored && shouldRestock(prev, next)) {
    direction = 1
  } else if (alreadyRestored && ACTIVE.has(next)) {
    direction = -1
  }

  if (direction === 0) return data

  const items = (originalDoc.items ?? []) as StockItem[]

  for (const item of items) {
    const quantity = Number(item.quantity)

    if (!Number.isFinite(quantity) || quantity <= 0) continue

    const variantID = refID(item.variant)
    const targetID = variantID ?? refID(item.product)

    if (targetID === null) continue

    await req.payload.db.updateOne({
      id: targetID,
      collection: variantID !== null ? 'variants' : 'products',
      data: {
        inventory: { $inc: quantity * direction },
      },
      req,
    })
  }

  data.inventoryRestored = direction === 1

  req.payload.logger.info({
    msg: direction === 1
      ? 'Order inventory restored'
      : 'Order inventory re-reserved',
    orderID: originalDoc.id,
    from: prev,
    to: next,
  })

  return data
}