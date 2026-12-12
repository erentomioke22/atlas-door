'use client'

import React from 'react'
import Link from 'next/link'
import { formatNumberFa, formatPriceFa } from '@/lib/utils'
import ImageCom from '../ui/Image'
import { ProductLite, ProductVariantLite } from '@/lib/types'
import { calculateDiscount } from '@/lib/ecommerce/pricing'

interface ProductCardProps {
  product: ProductLite
  draft?: boolean
}

function getImageUrl(image: any): string | null {
  if (!image) return null

  if (typeof image === 'string') return image

  if (typeof image === 'object' && image.url) {
    return image.url
  }

  return null
}

function getVariants(
  variants: ProductLite['variants'],
): ProductVariantLite[] {
  if (!variants) return []

  if (Array.isArray(variants)) return variants

  return variants.docs ?? []
}

function getVariantColors(variants: ProductVariantLite[]) {
  const colors = variants.flatMap((variant) =>
    (variant.options ?? []).map((option) => ({
      id: option.id ?? `${variant.id}-${option.value}`,
      label: option.label ?? '',
      value: option.value ?? '',
    })),
  )

  // جلوگیری از نمایش رنگ تکراری
  return colors.filter(
    (color, index, array) =>
      color.value &&
      array.findIndex((item) => item.value === color.value) === index,
  )
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  draft,
}) => {
  const link = draft
    ? `/edit-product/${product.slug}`
    : `/products/${product.slug}`

  const variants = getVariants(product.variants)

  const imageUrl = getImageUrl(product.gallery?.[0]?.image)

  const variantPrices = variants
    .map((variant) => {
      const price = Number(variant.priceInIRR)

      if (!Number.isFinite(price) || price <= 0) return null

      const discount = calculateDiscount(price, variant)

      return {
        originalPrice: price,
        finalPrice: discount.finalPrice,
        discountPercent: discount.discountPercent,
        isDiscountActive: discount.isDiscountActive,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)

  const productPrice = Number(product.priceInIRR)

  const prices = variantPrices.length
    ? variantPrices
    : productPrice > 0
      ? [{
          originalPrice: productPrice,
          finalPrice: productPrice,
          discountPercent: 0,
          isDiscountActive: false,
        }]
      : []

  const lowestPrice = prices.length
    ? [...prices].sort((a, b) => a.finalPrice - b.finalPrice)[0]
    : null

  const colors = getVariantColors(variants)

  return (
    <div className="sm:w-64 border-2 border-lcard dark:border-dcard rounded-3xl shadow-sm duration-500 max-sm:w-full py-2 space-y-2 px-3 select-none">

      <Link href={link as any}>
        {imageUrl && (
          <div className="relative w-full h-36 md:h-40 rounded-3xl">
            <ImageCom
              className="h-36 md:h-40 rounded-3xl w-full"
              alt={product.title}
              src={imageUrl}
            />
          </div>
        )}

        <h1 className="text-wrap line-clamp-3 text-xl hover:underline decoration-neutral-500 duration-150 decoration-2">
          {product.title}
        </h1>
      </Link>

      <div className="flex mt-2 gap-2 justify-between">

        <div className="gap-2">
          {lowestPrice ? (
            <>
              <h2 className="text-nowrap text-xl">
                {formatPriceFa(lowestPrice.finalPrice)} تومان
              </h2>

              {lowestPrice.isDiscountActive && (
                <div className="flex items-center gap-1">
                  <span className="line-through text-sm text-neutral-500">
                    {formatPriceFa(lowestPrice.originalPrice)}
                  </span>

                  <span className="text-orange p-1 rounded-lg bg-amber-100 text-xs">
                    {formatNumberFa(lowestPrice.discountPercent)}٪
                  </span>
                </div>
              )}
            </>
          ) : (
            <h2 className="text-sm text-neutral-500">
              برای اطلاع از قیمت تماس بگیرید
            </h2>
          )}
        </div>

        <div className="flex flex-wrap gap-1 my-auto">
          {colors.slice(0, 4).map((color) => (
            <div
              key={color.id}
              title={color.label}
              className="rounded-lg w-6 h-6 border "
              style={{
                backgroundColor: color.value,
              }}
            />
          ))}
        </div>

      </div>
    </div>
  )
}

export default ProductCard