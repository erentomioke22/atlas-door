
import { calculateDiscount } from '@/lib/ecommerce/pricing'
import type { DiscountFields } from '@/lib/ecommerce/pricing'
interface Props {
  price: number
  discount?: DiscountFields | null
}

export function DiscountBadge({
  price,
  discount,
}: Props) {
  const result = calculateDiscount(
    price,
    discount ?? {},
  )

  if (!result.isDiscountActive) {
    return null
  }

  return (
    <span className="inline-flex items-center rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white">
      {result.discountPercent.toLocaleString('fa-IR')}٪ تخفیف
    </span>
  )
}
