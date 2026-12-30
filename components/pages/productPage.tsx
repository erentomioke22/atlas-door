'use client'

import React, { useMemo, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import ImageCom from '@/components/ui/Image'
import { FaArrowLeftLong, FaPhone } from 'react-icons/fa6'
import { IoShareOutline } from 'react-icons/io5'
import { toast } from 'sonner'
import EmblaCarousel from '@/components/ui/carousel/carousel'
import { formatNumberFa, formatPriceFa } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import dynamic from 'next/dynamic'
import type { ServerSession } from '@/lib/get-session'
import type { ProductFull, ProductVariantLite, ProductImageLite } from '@/lib/types'
import { calculateDiscount } from '@/lib/ecommerce/pricing'
import RichTextRenderer from '@/components/RichText'
import Connected from '@/components/products/Connected'
import AddToCartButton from '../products/AddToCartButton'
import Link from 'next/link'

const Comments = dynamic(() => import('@/components/comments/comments'))

interface ProductPageProps {
  initialProduct: ProductFull
  session: ServerSession
}

function getVariants(product: ProductFull): ProductVariantLite[] {
  const variants = product.variants

  if (!variants) return []

  return Array.isArray(variants) ? variants : (variants.docs ?? [])
}

function getImageUrl(image: number | string | ProductImageLite | null | undefined): string | null {
  if (!image) return null

  if (typeof image === 'string') return image

  if (typeof image === 'object' && 'url' in image) {
    return image.url ?? null
  }

  return null
}

function getVariantTitle(variant: ProductVariantLite): string {
  console.log(variant)
  const labels = (variant.options ?? [])
    .map((option) => option.label || option.value)
    .filter((label): label is string => Boolean(label))

  return labels.length ? labels.join(' / ') : variant.title || `تنوع ${variant.id}`
}

function getVariantColor(variant: ProductVariantLite): string | null {
  const color = variant.options?.find((option) => {
    const value = option.value

    return typeof value === 'string' && /^#[0-9A-F]{3,8}$/i.test(value)
  })

  return color?.value ?? null
}

export default function ProductPage({ initialProduct, session }: ProductPageProps) {
  const product = initialProduct
  const router = useRouter()
  const pathname = usePathname()

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null)

  const variants = useMemo(() => getVariants(product), [product])

  const selectedVariant = useMemo(() => {
    if (selectedVariantId) {
      const selected = variants.find((variant) => String(variant.id) === selectedVariantId)

      if (selected) return selected
    }

    return variants.find((variant) => Number(variant.inventory ?? 0) > 0) ?? variants[0] ?? null
  }, [variants, selectedVariantId])

  const currentUrl = useMemo(() => {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.atlasdoors.ir'

    return `${baseUrl}${pathname}`
  }, [pathname])

  const galleryImages = useMemo(() => {
    return (product.gallery ?? [])
      .map((item) => ({
        src: getImageUrl(item.image),
        alt:
          item.image && typeof item.image === 'object' && 'alt' in item.image
            ? item.image.alt || item.caption || product.title
            : item.caption || product.title,
      }))
      .filter((item): item is { src: string; alt: string } => Boolean(item.src))
  }, [product.gallery, product.title])

  const selectedPrice = Number(selectedVariant?.priceInIRR ?? product.priceInIRR ?? 0)

  const selectedDiscount = selectedVariant
    ? calculateDiscount(selectedPrice, selectedVariant)
    : null

  const finalPrice = selectedDiscount?.finalPrice ?? selectedPrice

  const availableVariants = variants.filter((variant) => Number(variant.inventory ?? 0) > 0)

  const priceRange = useMemo(() => {
    const prices = variants
      .map((variant) => {
        const price = Number(variant.priceInIRR)

        if (!Number.isFinite(price) || price <= 0) return null

        return calculateDiscount(price, variant).finalPrice
      })
      .filter((price): price is number => price !== null)

    if (!prices.length) return null

    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    }
  }, [variants])

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          text: product.desc || '',
          url: currentUrl,
        })
      } else {
        await navigator.clipboard.writeText(currentUrl)
        toast.success('لینک محصول کپی شد')
      }
    } catch (error) {
      // لغو اشتراک‌گذاری توسط کاربر خطا محسوب نمی‌شود.
      if (error instanceof Error && error.name === 'AbortError') return

      try {
        await navigator.clipboard.writeText(currentUrl)
        toast.success('لینک محصول کپی شد')
      } catch {
        toast.error('امکان کپی کردن لینک وجود ندارد')
      }
    }
  }

  const handleCall = async () => {
    try {
      await navigator.clipboard.writeText('09901196140')
      toast.success('شماره تماس کپی شد')
    } catch {
      toast.error('امکان کپی کردن شماره وجود ندارد')
    }
  }

  const hasVariants = variants.length > 0
  const hasPrice = selectedPrice > 0
  const hasStock = selectedVariant ? Number(selectedVariant.inventory ?? 0) > 0 : false


  console.log(product)

  return (
    <div className="container max-w-4xl lg:max-w-6xl mx-auto px-4 lg:px-6 py-8 mt-16">
      {/* دکمه بازگشت */}

      <div className='flex justify-between flex-wrap  gap-2'>
      {product.category && typeof product.category === 'object' && (
      <Link
      className="text-sm text-neutral-500"
            href={`/products?category=${product.category.slug}`}
          >
          {product.category.title}
          </Link>
        )}
      <Button variant="back" onClick={() => router.back()} className="mb-6 text-sm flex">
        بازگشت
        <FaArrowLeftLong className="ml-2 my-auto" />
      </Button>
      </div>

      {/* هدر و دکمه‌ها */}
      <header className="space-y-5">
        <div className="flex justify-between flex-wrap gap-3">
          <div className="flex gap-2">
            <button
              onClick={handleCall}
              title="تماس"
              aria-label="تماس"
              className="bg-lcard dark:bg-dcard rounded-full p-2"
            >
              <FaPhone />
            </button>

            <button
              onClick={handleShare}
              title="اشتراک‌گذاری"
              aria-label="اشتراک‌گذاری"
              className="bg-lcard dark:bg-dcard rounded-full p-2"
            >
              <IoShareOutline />
            </button>

            <Comments
              target={{
                targetType: 'product',
                targetId: String(product.id),
                discussions: true,
              }}
              session={session}
            />
          </div>
        </div>

        <h1 className="text-2xl md:text-4xl w-full wrap-break-word leading-8 md:leading-15">
          {product.title}
        </h1>

        {product.desc && (
          <p className="text-sm md:text-base text-neutral-500 dark:text-neutral-400 leading-8">
            {product.desc}
          </p>
        )}


      </header>

      {/* اطلاعات محصول */}
      <div className="space-y-8 mt-8">
        {/* تصاویر محصول */}
        {galleryImages.length > 0 && (
          <section>
            <EmblaCarousel
              options={{ loop: false, direction: 'rtl' }}
              dot={galleryImages.length > 1}
              buttons={galleryImages.length > 1}
              autoScroll={false}
              length={galleryImages.length > 1}
            >
              {galleryImages.map((image, index) => (
                <div className="flex-none basis-full min-w-0 pl-2" key={`${image.src}-${index}`}>
                  <div className="relative w-full aspect-4/3 sm:aspect-16/10 md:aspect-video rounded-xl overflow-hidden bg-lcard dark:bg-dcard">
                    <ImageCom
                      className="w-full h-full object-contain"
                      src={image.src}
                      alt={`${image.alt} - تصویر ${index + 1}`}
                      size="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1100px"
                    />
                  </div>
                </div>
              ))}
            </EmblaCarousel>
          </section>
        )}

        {/* قیمت و واریانت‌ها */}
        <section className="space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="space-y-2">
              {priceRange && priceRange.min !== priceRange.max && (
                <p className="text-sm text-neutral-500">
                  قیمت از{' '}
                  <span className="text-black dark:text-white">
                    {formatPriceFa(priceRange.min)}
                  </span>{' '}
                  تا{' '}
                  <span className="text-black dark:text-white">
                    {formatPriceFa(priceRange.max)}
                  </span>{' '}
                  تومان
                </p>
              )}

              {hasPrice ? (
                <>
                  <p className="text-xl md:text-3xl font-semibold">
                    {formatPriceFa(finalPrice)} تومان
                  </p>

                  {selectedDiscount?.isDiscountActive && (
                    <div className="flex items-center gap-2">
                      <span className="line-through text-sm text-neutral-500">
                        {formatPriceFa(selectedDiscount.originalPrice)} تومان
                      </span>

                      <span className="text-orange-600 bg-amber-100 px-2 py-1 rounded-lg text-xs">
                        {formatNumberFa(selectedDiscount.discountPercent)}٪ تخفیف
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-neutral-500">برای اطلاع از قیمت تماس بگیرید</p>
              )}
            </div>

            {selectedVariant && (
              <p className="text-xs text-neutral-500">{hasStock ? 'موجود در انبار' : 'ناموجود'}</p>
            )}
          </div>

          {/* انتخاب واریانت */}
          {hasVariants && (
            <div className="space-y-3">
              <h2 className="text-sm font-medium">انتخاب تنوع محصول</h2>

              <div className="flex flex-wrap gap-3">
                {variants.map((variant) => {
                  const isAvailable = Number(variant.inventory ?? 0) > 0

                  const isSelected = String(selectedVariant?.id) === String(variant.id)

                  const color = getVariantColor(variant)

                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setSelectedVariantId(String(variant.id))}
                      title={getVariantTitle(variant)}
                      aria-label={getVariantTitle(variant)}
                      aria-pressed={isSelected}
                      className={`relative flex items-center gap-2 rounded-xl border-2 p-2 transition-all
          ${
            isSelected
              ? 'border-black dark:border-white ring-2 ring-black/20 dark:ring-white/20'
              : 'border-lcard dark:border-dcard hover:border-lbtn'
          }
          disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      {/* دایره رنگ */}
                      {color ? (
                        <span
                          className="h-7 w-7 rounded-full border border-black/20 shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                      ) : (
                        <span className="h-7 w-7 rounded-full bg-lcard dark:bg-dcard" />
                      )}

                      {/* نام رنگ */}
                      <span className="text-sm">{getVariantTitle(variant)}</span>

                      {/* علامت انتخاب */}
                      {isSelected && (
                        <span className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white dark:bg-white dark:text-black text-xs">
                          ✓
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* افزودن به سبد خرید */}
          <div className="flex flex-wrap gap-3">
            {selectedVariant && (
              <AddToCartButton
                productId={product.id}
                variantId={selectedVariant.id}
                stocks={Number(selectedVariant.inventory ?? 0)}
                disabled={!hasStock}
              />
            )}

            {!hasVariants && (
              <p className="text-sm text-neutral-500">
                برای ثبت سفارش این محصول با ما تماس بگیرید.
              </p>
            )}
          </div>
        </section>

        {/* مشخصات محصول */}
        <section className="rounded-2xl bg-lcard dark:bg-dcard p-4 space-y-4">
          <h2 className="text-lg font-semibold">مشخصات محصول</h2>

          {product.material && (
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-neutral-500">جنس</span>
              <span>{product.material}</span>
            </div>
          )}

          {product.dimensions && (
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-neutral-500">ابعاد</span>
              <span>{product.dimensions}</span>
            </div>
          )}

          {typeof product.assemblyRequired === 'boolean' && (
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-neutral-500">نیاز به نصب</span>
              <span>{product.assemblyRequired ? 'دارد' : 'ندارد'}</span>
            </div>
          )}
        </section>
      </div>

      {/* توضیحات محصول */}
      {product.content && (
        <article className="content wrap-break-word w-full normal-case leading-relaxed md:text-lg max-md:text-sm my-12 prose prose-lg dark:prose-invert max-w-none">
          <RichTextRenderer data={product.content} />
        </article>
      )}

      {/* محصولات مرتبط */}
      {product.relatedProducts?.length > 0 && (
        <section className="space-y-6 mt-12">
          <div>
            <h2 className="text-lg sm:text-xl text-neutral-500 dark:text-neutral-300">
              <span className="text-2xl sm:text-4xl text-black dark:text-white">محصولات</span> مرتبط
            </h2>
          </div>

          <Connected relatedProducts={product.relatedProducts} />
        </section>
      )}
    </div>
  )
}
