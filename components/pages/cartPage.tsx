'use client'

import { useMemo, useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart, useEcommerce } from '@payloadcms/plugin-ecommerce/client/react'
import { toast } from 'sonner'
import { FaTrash, FaShoppingBag, FaArrowLeft, FaLock, FaInfoCircle } from 'react-icons/fa'

import { formatPriceFa } from '@/lib/utils'
import { calculateDiscount } from '@/lib/ecommerce/pricing'
import { ServerSession } from '@/lib/get-session'
import CartQuantityControls from '@/components/products/CartQuantityControls'
import CartItemSkeleton from '../cart/CartItemSkeleton'
import DiscountCountdown from '@/components/cart/DiscountCountdown'
import { syncCartInventory } from '@/actions/sync-cart-inventory'
import { CheckoutForm } from '@/components/checkout/CheckoutForm'
import { useLinkCart } from '@/hook/useLinkCart'

interface Props {
  session: ServerSession
}

function getRelation(value: any) {
  return value && typeof value === 'object' ? value : null
}

function getRelationID(value: any): string | null {
  if (value == null) return null

  if (typeof value === 'object') {
    return value.id != null ? String(value.id) : null
  }

  return String(value)
}

function getImageURL(image: any): string | null {
  if (!image) return null

  if (typeof image === 'string') {
    return image
  }

  if (typeof image === 'object') {
    return image.url || image.thumbnailURL || null
  }

  return null
}

function getProductImage(product: any, variant: any): string | null {
  const gallery = Array.isArray(product?.gallery) ? product.gallery : []

  const selectedOptionIDs = new Set(
    (variant?.options ?? []).map((option: any) => getRelationID(option)).filter(Boolean),
  )

  // ابتدا تصویر واریانت انتخاب شده
  const variantImage = gallery.find((item: any) => {
    const optionID = getRelationID(item?.variantOption)
    return optionID && selectedOptionIDs.has(optionID) && getImageURL(item?.image)
  })

  // سپس تصویر عمومی
  const generalImage = gallery.find((item: any) => !item?.variantOption && getImageURL(item?.image))

  return (
    getImageURL(variantImage?.image) ??
    getImageURL(generalImage?.image) ??
    getImageURL(gallery[0]?.image) ??
    null
  )
}

function getVariantColor(variant: ProductVariantLite): string | null {
  const color = variant.options?.find((option) => {
    const value = option.value

    return typeof value === 'string' && /^#[0-9A-F]{3,8}$/i.test(value)
  })

  return color?.value ?? null
}


function getVariantName(variant: any): string {
  if (!variant) return ''

  if (variant.title) return variant.title

  const options = variant.options ?? []

  return options
    .map((option: any) => {
      if (typeof option === 'string') return option

      return option?.label || option?.value || ''
    })
    .filter(Boolean)
    .join(' / ')
}

function formatPrice(value: number) {
  return `${formatPriceFa(value)} تومان`
}

export default function CartPageClient({ session }: Props) {

  const { cart, clearCart, removeItem, decrementItem, isLoading } = useCart()

  const { refreshCart } = useEcommerce()

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [processing, setProcessing] = useState<string | null>(null)
  const [clearing, setClearing] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string
    title: string
  } | null>(null)

  const [confirmClear, setConfirmClear] = useState(false)
  const [inventorySyncing, setInventorySyncing] = useState(false)
  const [inventorySynced, setInventorySynced] = useState(false)
  const [inventoryError, setInventoryError] = useState(false)

  const inventoryInFlightRef = useRef(false)
  const initialSyncKeyRef = useRef<string | null>(null)
  const items = (cart?.items ?? []) as any[]
  const expiredDiscountsRef = useRef(new Set<string>())

  const refreshInFlightRef = useRef(false)

  const { linked, error: linkError, isLinking, retry: retryLink } = useLinkCart(session?.user?.id)

  const runInventorySync = useCallback(async () => {
    if (!session?.user?.id) {
      throw new Error('برای بررسی موجودی باید وارد حساب شوید.')
    }

    if (!linked) {
      throw new Error('سبد خرید هنوز به حساب شما متصل نشده است.')
    }

    if (!cart?.id) {
      throw new Error('سبد خرید پیدا نشد.')
    }

    if (inventoryInFlightRef.current) {
      throw new Error('بررسی موجودی در حال انجام است.')
    }

    inventoryInFlightRef.current = true
    setInventorySyncing(true)
    setInventoryError(false)

    try {
      const result = await syncCartInventory(Number(cart.id))
      console.log('Server cart sync result:', result)
      // همیشه بعد از بررسی سرور، اطلاعات سبد را تازه کن.
      await refreshCart()

      if (result.removed > 0 || result.reduced > 0) {
        if (result.removed > 0 && result.reduced > 0) {
          toast.warning(
            `${result.removed} محصول ناموجود حذف و تعداد ${result.reduced} محصول اصلاح شد.`,
          )
        } else if (result.removed > 0) {
          toast.warning(`${result.removed} محصول ناموجود از سبد خرید حذف شد.`)
        } else {
          toast.warning(`تعداد ${result.reduced} محصول مطابق موجودی انبار اصلاح شد.`)
        }

        setLastUpdated(new Date())

        return false
      }

      setLastUpdated(new Date())
      setInventorySynced(true)

      return true
    } catch (error) {
      console.error('Inventory sync failed:', error)

      setInventoryError(true)

      throw error
    } finally {
      inventoryInFlightRef.current = false
      setInventorySyncing(false)
    }
  }, [session?.user?.id, linked, cart?.id, refreshCart])

  const handleDiscountExpire = async (id: string) => {
    if (expiredDiscountsRef.current.has(id)) return

    expiredDiscountsRef.current.add(id)

    if (refreshInFlightRef.current) return

    refreshInFlightRef.current = true

    try {
      await refreshCart()

      setLastUpdated(new Date())

      toast.info('زمان تخفیف به پایان رسید؛ قیمت‌ها به‌روزرسانی شدند')
    } catch (error) {
      console.error(error)

      toast.error('به‌روزرسانی قیمت ناموفق بود')
    } finally {
      refreshInFlightRef.current = false
    }
  }
  const cartBlocked =
    !!session?.user?.id &&
    (!linked || isLinking || linkError || !inventorySynced || inventorySyncing || inventoryError)

  const handleBeforeCheckout = async (): Promise<boolean> => {
    try {
      const unchanged = await runInventorySync()

      if (!unchanged) {
        setInventorySynced(true)
        return false
      }

      return true
    } catch (error) {
      console.error(error)
      toast.error('امکان بررسی موجودی وجود ندارد. لطفاً دوباره تلاش کنید.')
      return false
    }
  }

  const handleRefreshCart = async () => {
    if (inventorySyncing || isLoading || processing || clearing) return

    try {
      await runInventorySync()

      setInventorySynced(true)

      toast.success('سبد خرید و موجودی محصولات بررسی شد.')
    } catch (error) {
      console.error(error)
      toast.error('بررسی موجودی و به‌روزرسانی سبد ناموفق بود.')
    }
  }

  const handleConfirmDelete = async () => {
    if (!confirmDelete || processing || isLoading) return
    if (cartBlocked) return
    const itemId = confirmDelete.id

    setProcessing(itemId)

    try {
      await removeItem(itemId)

      toast.success('محصول از سبد خرید حذف شد')

      setConfirmDelete(null)
    } catch (error) {
      console.error(error)
      toast.error('حذف محصول ناموفق بود')
    } finally {
      setProcessing(null)
    }
  }

  const cartSummary = useMemo(() => {
    let originalTotal = 0
    let finalTotal = 0
    let totalQuantity = 0

    const lines = items.map((item) => {
      const product = getRelation(item.product)
      const variant = getRelation(item.variant)

      const quantity = Math.max(0, Number(item.quantity ?? 0))

      // اولویت با قیمت واریانت است
      const originalPrice = Number(variant?.priceInIRR ?? product?.priceInIRR ?? 0)

      const discountData = variant ?? {}

      const discount = calculateDiscount(originalPrice, discountData ?? {})

      const finalPrice = discount.finalPrice

      // اولویت موجودی واریانت
      const stock = Number(variant?.inventory ?? product?.inventory ?? 0)

      const lineOriginalTotal = originalPrice * quantity
      const lineFinalTotal = finalPrice * quantity

      originalTotal += lineOriginalTotal
      finalTotal += lineFinalTotal
      totalQuantity += quantity

      return {
        id: item.id,
        product,
        variant,
        quantity,
        originalPrice,
        finalPrice,
        discount,
        lineTotal: lineFinalTotal,
        stock,
        discountEndDate: discountData?.discountEndDate ?? null,
      }
    })

    return {
      lines,
      originalTotal,
      finalTotal,
      totalDiscount: originalTotal - finalTotal,
      totalQuantity,
    }
  }, [items])

  useEffect(() => {
    if (!session?.user?.id) return
    if (isLoading || !cart?.id || !linked) return
    if (initialSyncKeyRef.current === String(cart.id)) return

    initialSyncKeyRef.current = String(cart.id)

    void runInventorySync().catch((error) => {
      console.error('Initial inventory sync failed:', error)

      // اگر خطا شد اجازه تلاش مجدد بده.
      initialSyncKeyRef.current = null
    })
  }, [session?.user?.id, cart?.id, linked, isLoading, runInventorySync])

  useEffect(() => {
    if (!isLoading && cart) {
      setLastUpdated((previous) => previous ?? new Date())
    }
  }, [isLoading, cart])

  const handleClearCart = async () => {
    if (clearing || isLoading || items.length === 0) return

    setClearing(true)

    try {
      await clearCart()

      setConfirmClear(false)

      toast.success('سبد خرید خالی شد')
    } catch (error) {
      console.error(error)
      toast.error('خالی کردن سبد خرید ناموفق بود')
    } finally {
      setClearing(false)
    }
  }

  if (isLoading && !cart) {
    return (
      <main className="container max-w-7xl mx-auto px-4 py-10 space-y-5">
        <div className="h-8 w-48 rounded-lg bg-neutral-200 dark:bg-neutral-800 animate-pulse" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <section className="lg:col-span-2 space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <CartItemSkeleton key={index} />
            ))}
          </section>

          <aside>
            <div className="h-80 rounded-2xl bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
          </aside>
        </div>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container max-w-6xl mx-auto px-4 py-20">
        <div className="min-h-80 flex flex-col items-center justify-center text-center gap-5">
          <div className="w-24 h-24 rounded-full bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
            <FaShoppingBag className="text-4xl text-neutral-400" />
          </div>

          <h1 className="text-2xl font-bold">سبد خرید شما خالی است</h1>

          <p className="text-sm text-neutral-500">هنوز محصولی به سبد خرید خود اضافه نکرده‌اید.</p>

          <Link
            href="/products"
            className="px-7 py-3 rounded-xl bg-black text-white dark:bg-white dark:text-black"
          >
            مشاهده محصولات
          </Link>
        </div>
      </div>
    )
  }

  return (
    <main className="container max-w-7xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">سبد خرید</h1>

          <p className="text-sm text-neutral-500 mt-2">
            {cartSummary.totalQuantity.toLocaleString('fa-IR')} عدد محصول در سبد خرید
          </p>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={handleRefreshCart}
            disabled={cartBlocked || refreshing || isLoading}
            className="flex items-center gap-2 text-sm text-blue-500 disabled:opacity-50"
          >
            <span className={inventorySyncing || refreshing ? 'animate-spin' : ''}>↻</span>

            {inventorySyncing || refreshing ? 'در حال به‌روزرسانی...' : 'به‌روزرسانی سبد'}
          </button>

          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={cartBlocked || clearing || isLoading}
            className="flex items-center gap-2 text-sm text-red-500 disabled:opacity-50"
          >
            <FaTrash />
            حذف همه محصولات
          </button>
        </div>
      </div>
      {session?.user?.id && (
        <div className="mb-6 space-y-3">
          {isLinking && (
            <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              در حال اتصال سبد خرید به حساب کاربری...
            </div>
          )}

          {linkError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              <p className="font-semibold">اتصال سبد خرید به حساب شما ناموفق بود.</p>

              <p className="mt-1">تا زمان اتصال موفق، امکان تغییر سبد و ثبت سفارش وجود ندارد.</p>

              <button
                type="button"
                onClick={retryLink}
                disabled={isLinking}
                className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-50"
              >
                تلاش مجدد برای اتصال
              </button>
            </div>
          )}

          {linked && inventorySyncing && (
            <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-700 dark:border-teal-900 dark:bg-teal-950/30 dark:text-teal-300">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              در حال بررسی قیمت و موجودی محصولات...
            </div>
          )}

          {inventoryError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              بررسی موجودی با خطا مواجه شد. تا رفع خطا امکان ثبت سفارش وجود ندارد.
              <button
                type="button"
                onClick={handleRefreshCart}
                className="mr-3 font-semibold underline"
              >
                تلاش مجدد
              </button>
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart items */}
        <section className="lg:col-span-2 space-y-4">
          {cartSummary.lines.map((line) => {
            const product = line.product ?? {}
            const variant = line.variant
            // console.log(line,product)
            const title = product?.title || 'محصول'
            const category = product?.category.title || 'دسته بندي'
            const slug = product?.slug || '/'
            const categorySlug = product?.category.slug || '/'
            const image = getProductImage(product, variant)
            const color = getVariantColor(variant)
            console.log(line , product)

            return (
              <article
                key={line.id}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Image */}
                  <div className="relative w-full sm:w-32 aspect-square shrink-0 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                    {image ? (
                      <Image
                        src={image}
                        alt={title}
                        fill
                        sizes="(max-width: 640px) 100vw, 128px"
                        // className="object-contain p-1 rounded-2xl"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-400">
                        <FaShoppingBag className="text-3xl" />
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${slug}`}
                        className="font-semibold text-base md:text-2xl"
                      >
                        {title}
                      </Link>
                      {getVariantName(variant) && (
                        <p className="text-sm text-neutral-500 mt-2">
                          تنوع: {getVariantName(variant)}
                        </p>
                      )}
<Link
      className="text-sm text-neutral-500"
      href={`/products?category=${categorySlug}`}
      >
          {category}
          </Link>

            {color ? (
              <div
                className="h-7 w-7 rounded-xl border border-black/20 shadow-sm"
                style={{ backgroundColor: color }}
              />
            ) : (
              <div className="h-7 w-7 rounded-xl bg-lcard dark:bg-dcard" />
            )}

                      {line.stock > 0 && line.stock <= 3 && (
                        <div className="mt-3 flex items-center gap-2 text-xs text-orange-600">
                          <FaInfoCircle />

                          <span>
                            موجودی محدود! فقط {line.stock.toLocaleString('fa-IR')} عدد باقی مانده
                            است.
                          </span>
                        </div>
                      )}


                    </div>

                    {/* Price */}
                    <div className="space-y-1">
                      {line.discount.isDiscountActive && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-neutral-400 line-through">
                            {formatPrice(line.originalPrice)}
                          </span>

                          <span className="text-xs text-red-600 bg-red-50 dark:bg-red-950 px-2 py-1 rounded-md">
                            {line.discount.discountPercent.toLocaleString('fa-IR')}٪ تخفیف
                          </span>
                        </div>
                      )}
                      {line.discount.isDiscountActive && (
                        <DiscountCountdown
                          endDate={line.discountEndDate}
                          onExpire={() => handleDiscountExpire(String(line.variant?.id ?? line.id))}
                        />
                      )}
                      <p className="font-bold text-lg">{formatPrice(line.finalPrice)}</p>

                      <p className="text-xs text-neutral-500">
                        جمع این ردیف: {formatPrice(line.lineTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3">
                    <div className={cartBlocked ? 'pointer-events-none opacity-50' : ''}>
                      <CartQuantityControls
                        itemId={String(line.id)}
                        quantity={line.quantity}
                        stocks={line.stock}
                        showRemove
                        onRequestRemove={() =>
                          setConfirmDelete({
                            id: String(line.id),
                            title: product.title || 'محصول',
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
          <div className="flex justify-between flex-wrap gap-2">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-black dark:hover:text-white"
            >
              <FaArrowLeft />
              ادامه خرید
            </Link>
            {lastUpdated && (
              <p className="text-xs text-neutral-500">
                آخرین به‌روزرسانی:{' '}
                {lastUpdated.toLocaleTimeString('fa-IR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </p>
            )}
          </div>
        </section>

        {/* Summary */}
        <aside className="lg:col-span-1">
          <div className="sticky top-28 rounded-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-6">
            <h2 className="text-xl font-bold">خلاصه سفارش</h2>

            <div className="space-y-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">تعداد محصولات</span>

                <span>{cartSummary.totalQuantity.toLocaleString('fa-IR')}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">قیمت محصولات</span>

                <span>{formatPrice(cartSummary.originalTotal)}</span>
              </div>

              {cartSummary.totalDiscount > 0 && (
                <div className="flex justify-between gap-3 text-red-500">
                  <span>تخفیف شما</span>

                  <span>{formatPrice(cartSummary.totalDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between gap-3">
                <span className="text-neutral-500">هزینه ارسال</span>

                <span className="text-xs">پس از هماهنگی</span>
              </div>

              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-5 flex justify-between gap-3 font-bold">
                <span>مبلغ نهایی</span>

                <span className="text-lg">{formatPrice(cartSummary.finalTotal)}</span>
              </div>
            </div>

            {session?.user?.id && (
              <section
                id="checkout-section"
                // className="mt-8 rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800 md:p-8"
              >
                <div className="mb-6">
                  <h2 className="text-xl font-bold">تکمیل اطلاعات و ثبت سفارش</h2>

                  <p className="mt-2 text-sm text-neutral-500">
                    آدرس تحویل و روش پرداخت را مشخص کنید و سفارش خود را ثبت کنید.
                  </p>
                </div>

                <CheckoutForm
                  user={{
                    id: String(session.user.id),
                    name: session.user.name ?? null,
                    email: session.user.email ?? null,
                  }}
                  onBeforeCheckout={handleBeforeCheckout}
                />
              </section>
            )}

            {!session && (
              <p className="text-xs text-center text-neutral-500 leading-6">
                برای ثبت سفارش ابتدا وارد حساب کاربری خود شوید. محصولات سبد خرید شما حفظ خواهند شد.
              </p>
            )}

            <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4 text-xs text-neutral-500 leading-7 space-y-2">
              <div className="flex gap-2 text-xs">
                <FaInfoCircle className="text-xl" />
                <p>مبلغ سفارش پرداخت نشده و در صورت اتمام موجودی ، کالا ها از سبد حذف میشوند.</p>
              </div>
              <div className="flex gap-2 text-xs">
                <FaInfoCircle className="text-xl" />
                <p>در صروت تغییر قیمت محصول و یا اتمام زمان تخفیف ، قیمت محصول تغییر خواهد کرد.</p>
              </div>
              <div className="flex gap-2 text-xs">
                <FaInfoCircle className="text-xl" />
                <p>
                  شما میتوانید فاکتور خرید خود را پس از تحویل سفارش از بخش سفارشات در حساب کاربری
                  خود دریافت نمایید.
                </p>
              </div>
              <div className="flex gap-2 text-xs">
                <FaInfoCircle className="text-xl" />
                <p>لطفا قبل از نهایی کردن سفارش خود بابت هزینه ارسالبا ما تماس بگیرید.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {(confirmDelete || confirmClear) && (
        <div
          className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              if (!processing && !clearing) {
                setConfirmDelete(null)
                setConfirmClear(false)
              }
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 p-6 shadow-xl space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-red-100 dark:bg-red-950 flex items-center justify-center">
                <FaTrash className="text-red-500" />
              </div>

              <h3 className="font-bold text-lg">تأیید حذف</h3>
            </div>

            <p className="text-sm text-neutral-500 leading-7">
              {confirmClear
                ? 'آیا مطمئن هستید که می‌خواهید تمام محصولات سبد خرید را حذف کنید؟'
                : `آیا از حذف «${confirmDelete?.title}» از سبد خرید مطمئن هستید؟`}
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(null)
                  setConfirmClear(false)
                }}
                disabled={!!processing || clearing}
                className="flex-1 rounded-xl border py-3 text-sm disabled:opacity-50"
              >
                انصراف
              </button>

              <button
                type="button"
                onClick={confirmClear ? handleClearCart : handleConfirmDelete}
                disabled={!!processing || clearing}
                className="flex-1 rounded-xl bg-red-600 text-white py-3 text-sm disabled:opacity-50"
              >
                {processing || clearing ? 'در حال حذف...' : 'بله، حذف شود'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
