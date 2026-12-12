
'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
import type { Cart, Media, Product, Variant } from '@/payload-types'

type Props = {
  mode?: 'full' | 'summary'
}

function relation<T>(value: number | T | null | undefined): T | null {
  if (!value || typeof value === 'number') return null
  return value
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('fa-IR').format(value) + ' تومان'
}

export function CartItems({ mode = 'full' }: Props) {
  const {
    cart,
    incrementItem,
    decrementItem,
    removeItem,
    isLoading,
  } = useCart()

  const items = (cart as Cart | null)?.items ?? []

  if (!items.length) {
    return (
      <div className="rounded-xl bg-gray-50 p-6 text-center">
        <p className="font-medium">سبد خرید شما خالی است.</p>
        <Link
          href="/products"
          className="mt-3 inline-block text-sm text-teal-700"
        >
          مشاهده محصولات
        </Link>
      </div>
    )
  }

  let subtotal = 0

  const preparedItems = items.map((item) => {
    const product = relation<Product>(item.product)
    const variant = relation<Variant>(item.variant)

    const originalPrice = Number(variant?.priceInIRR ?? 0)
    const finalPrice = Number(
      variant?.discountIsActive && variant.discountedPrice != null
        ? variant.discountedPrice
        : originalPrice,
    )

    subtotal += finalPrice * item.quantity

    const galleryImage = relation<Media>(
      product?.gallery?.[0]?.image,
    )

    return {
      item,
      product,
      variant,
      image: galleryImage,
      originalPrice,
      finalPrice,
    }
  })

  return (
    <div className="space-y-4">
      {preparedItems.map(
        ({
          item,
          product,
          variant,
          image,
          originalPrice,
          finalPrice,
        }) => {
          const title = product?.title || 'محصول'
          const imageURL = image?.url || null
          const hasDiscount = finalPrice < originalPrice

          return (
            <div
              key={item.id}
              className="flex gap-3 border-b pb-4 last:border-0"
            >
              {imageURL ? (
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  <Image
                    src={imageURL}
                    alt={image?.alt || title}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="h-20 w-20 shrink-0 rounded-lg bg-gray-100" />
              )}

              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold">{title}</p>

                {variant?.title && (
                  <p className="mt-1 text-xs text-gray-500">
                    ویژگی: {variant.title}
                  </p>
                )}

                <div className="mt-2">
                  {hasDiscount && (
                    <p className="text-xs text-gray-400 line-through">
                      {formatPrice(originalPrice)}
                    </p>
                  )}

                  <p className="text-sm font-bold text-teal-700">
                    {formatPrice(finalPrice)}
                  </p>
                </div>

                {mode === 'full' && (
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-3 rounded-lg border px-2 py-1">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => decrementItem(item.id!)}
                        aria-label="کاهش تعداد"
                      >
                        −
                      </button>

                      <span className="min-w-5 text-center text-sm">
                        {item.quantity}
                      </span>

                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => incrementItem(item.id!)}
                        aria-label="افزایش تعداد"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => removeItem(item.id!)}
                      className="text-xs text-red-600"
                    >
                      حذف
                    </button>
                  </div>
                )}

                {mode === 'summary' && (
                  <p className="mt-1 text-xs text-gray-500">
                    تعداد: {item.quantity}
                  </p>
                )}
              </div>
            </div>
          )
        },
      )}

      <div className="flex items-center justify-between border-t pt-4 font-bold">
        <span>جمع اقلام</span>
        <span>{formatPrice(subtotal)}</span>
      </div>
    </div>
  )
}
