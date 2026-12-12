import type { ProductsValidation } from '@payloadcms/plugin-ecommerce/types'

import { calculateDiscount } from '@/lib/ecommerce/pricing'

export const validateCheckoutProduct: ProductsValidation = ({
  currency,
  product,
  variant,
  quantity,
}) => {
  if (!currency) {
    throw new Error('Currency must be provided for product validation.')
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error('تعداد محصول نامعتبر است.')
  }

  const selectedItem = variant ?? product
  const priceField = `priceIn${currency.toUpperCase()}`

  const price = (
    selectedItem as unknown as Record<string, unknown>
  )[priceField]

  if (
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price <= 0
  ) {
    throw new Error('قیمت محصول معتبر نیست.')
  }

  const inventory = selectedItem.inventory

  if (
    inventory === 0 ||
    (typeof inventory === 'number' &&
      (!Number.isFinite(inventory) || inventory < quantity))
  ) {
    throw new Error('موجودی محصول کافی نیست.')
  }

  if (currency.toUpperCase() === 'IRR') {
    const discount = calculateDiscount(
      price,
      variant
        ? {
            discountEnabled: variant.discountEnabled,
            discountValue: variant.discountValue,
            discountStartDate: variant.discountStartDate,
            discountEndDate: variant.discountEndDate,
          }
        : {},
    )

    if (
      !Number.isFinite(discount.finalPrice) ||
      discount.finalPrice < 0
    ) {
      throw new Error('قیمت نهایی محصول معتبر نیست.')
    }
  }
}