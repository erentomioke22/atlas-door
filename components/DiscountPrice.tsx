
import { formatPriceFa } from '@/lib/utils'
import { calculateDiscount } from '@/lib/ecommerce/pricing'
import type { DiscountFields } from '@/lib/ecommerce/pricing'
interface Props {
  price: number
  discount?: DiscountFields | null
  className?: string
}

export function DiscountPrice({
  price,
  discount,
  className,
}: Props) {
  const result = calculateDiscount(
    price,
    discount ?? {},
  )

  const format = (value: number) =>
    `${formatPriceFa(value)} تومان`

  if (result.isDiscountActive) {
    return (
      <div className={className}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400 line-through">
              {format(result.originalPrice)}
            </span>

            <span className="rounded-md bg-red-100 px-2 py-1 text-xs font-bold text-red-600">
              {result.discountPercent.toLocaleString('fa-IR')}٪ تخفیف
            </span>
          </div>

          <span className="text-xl font-bold text-red-600">
            {format(result.finalPrice)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <span className="text-xl font-bold">
        {format(price)}
      </span>
    </div>
  )
}

