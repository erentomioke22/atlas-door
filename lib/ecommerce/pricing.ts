export interface DiscountFields {
  discountEnabled?: boolean | null
  discountValue?: number | null
  discountStartDate?: string | null
  discountEndDate?: string | null
}

export interface DiscountResult {
  originalPrice: number
  discountAmount: number
  discountPercent: number
  finalPrice: number
  isActive: boolean
  isDiscountActive: boolean
}

type DiscountableItem = DiscountFields & {
  priceInIRR?: number | null
}

function getDiscountResult(
  originalPrice: number,
  discount: DiscountFields,
  now: Date,
): DiscountResult {
  const inactive: DiscountResult = {
    originalPrice,
    discountAmount: 0,
    discountPercent: 0,
    finalPrice: originalPrice,
    isActive: false,
    isDiscountActive: false,
  }

  if (
    !Number.isFinite(originalPrice) ||
    originalPrice <= 0 ||
    discount.discountEnabled !== true
  ) {
    return inactive
  }

  if (!discount.discountStartDate || !discount.discountEndDate) {
    return inactive
  }

  const start = new Date(discount.discountStartDate).getTime()
  const end = new Date(discount.discountEndDate).getTime()
  const current = now.getTime()

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start >= end ||
    current < start ||
    current >= end
  ) {
    return inactive
  }

  const percent = Number(discount.discountValue)

  if (
    !Number.isFinite(percent) ||
    percent <= 0 ||
    percent > 100
  ) {
    return inactive
  }

  const discountAmount = Math.round(
    (originalPrice * percent) / 100,
  )

  return {
    originalPrice,
    discountAmount,
    discountPercent: percent,
    finalPrice: originalPrice - discountAmount,
    isActive: true,
    isDiscountActive: true,
  }
}

export function calculateDiscount(
  item: DiscountableItem,
  now?: Date,
): DiscountResult

export function calculateDiscount(
  originalPrice: number,
  discount: DiscountFields,
  now?: Date,
): DiscountResult

export function calculateDiscount(
  itemOrPrice: DiscountableItem | number,
  discountOrDate?: DiscountFields | Date,
  providedDate?: Date,
): DiscountResult {
  if (typeof itemOrPrice === 'number') {
    const discount =
      discountOrDate instanceof Date
        ? {}
        : discountOrDate ?? {}

    const now =
      discountOrDate instanceof Date
        ? discountOrDate
        : providedDate ?? new Date()

    return getDiscountResult(itemOrPrice, discount, now)
  }

  return getDiscountResult(
    Number(itemOrPrice.priceInIRR ?? 0),
    itemOrPrice,
    discountOrDate instanceof Date
      ? discountOrDate
      : new Date(),
  )
}