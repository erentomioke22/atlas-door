'use client'

import { useMemo, useState } from 'react'
import Offcanvas from '@/components/ui/offcanvas'
import OrderDetails from '@/components/OrderDetails'
import { IoClose } from 'react-icons/io5'
import { Button } from '../ui/button'

export type OrderStatus =
  | 'processing'
  | 'completed'
  | 'cancelled'
  | 'refunded'
  | 'shipped'
  | 'returned'
  | 'confirmed'
  | null

export type OrderCardData = {
  id: number
  status: OrderStatus
  amount: number
  currency: 'IRR'
  originalTotal: number | null
  discountTotal: number | null
  discountFinalTotal: number | null
  customerEmail: string | null
  createdAt: string
  updatedAt: string
  shippingAddress: {
    firstName: string
    lastName: string
    phone: string
    addressLine1: string
    addressLine2: string
    city: string
    state: string
    postalCode: string
    country: string
  } | null
  items: {
    id: string
    quantity: number
    productTitle: string
    productID: number | null
    variantID: number | null
  }[]
}

type Props = {
  orders: OrderCardData[]
}

const statusInfo: Record<Exclude<OrderStatus, null>, { label: string; className: string }> = {
  processing: {
    label: 'در حال پردازش',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  },
  completed: {
    label: 'تکمیل‌شده',
    className: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  },
  cancelled: {
    label: 'لغوشده',
    className: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  },
  refunded: {
    label: 'بازپرداخت‌شده',
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  },
  shipped: {
    label: 'ارسال شده',
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  },
  returned: {
    label: 'برگشت خورده',
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  },
  confirmed: {
    label: 'تایید شده',
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  },
}

export function getOrderStatus(status: OrderStatus) {
  if (!status) {
    return {
      label: 'نامشخص',
      className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    }
  }

  return statusInfo[status]
}

export function formatPrice(price: number) {
  return `${Math.round(price).toLocaleString('fa-IR')} تومان`
}

export function formatOrderDate(date: string) {
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date))
}

export default function OrderPage({ orders }: Props) {
  const [activeFilter, setActiveFilter] = useState<'all' | Exclude<OrderStatus, null>>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [close, setClose] = useState(false)

  const filteredOrders = useMemo(() => {
    const query = searchQuery
      .trim()
      .toLowerCase()
      .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))

    return orders.filter((order) => {
      // فیلتر وضعیت
      const matchesStatus = activeFilter === 'all' || order.status === activeFilter

      // جستجوی شماره سفارش
      const matchesID = String(order.id).includes(query)

      // جستجوی ایمیل
      const matchesEmail = (order.customerEmail ?? '').toLowerCase().includes(query)

      // جستجوی نام محصولات
      const matchesProduct = order.items.some((item) =>
        item.productTitle.toLowerCase().includes(query),
      )

      const matchesSearch = !query || matchesID || matchesEmail || matchesProduct

      return matchesStatus && matchesSearch
    })
  }, [orders, activeFilter, searchQuery])

  const filters: {
    value: 'all' | Exclude<OrderStatus, null>
    label: string
  }[] = [
    { value: 'all', label: 'همه' },
    { label: 'در حال پردازش', value: 'processing' },
    { label: 'ارسال شده', value: 'shipped' },
    { label: 'تحویل داده شده', value: 'completed' },
    { label: 'لغو شده', value: 'cancelled' },
    { label: 'مرجوع شده', value: 'returned' },
    { label: 'بازپرداخت شده', value: 'refunded' },
    { label: 'تأیید شده', value: 'confirmed' },
  ]

  return (
    <div className="space-y-7" dir="rtl">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ltext dark:text-dtext">سفارش‌های من</h1>

          <p className="mt-2 text-sm text-lmuted dark:text-dmuted">
            مشاهده و پیگیری سفارش‌هایی که ثبت کرده‌اید
          </p>
        </div>

        <div className="rounded-xl bg-lcard px-4 py-3 dark:bg-dcard">
          <span className="text-sm text-lmuted dark:text-dmuted">تعداد کل سفارش‌ها:</span>

          <span className="mr-2 font-bold text-ltext dark:text-dtext">
            {orders.length.toLocaleString('fa-IR')}
          </span>
        </div>
      </div>
      {/* Search */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="جستجو بر اساس شماره سفارش، نام محصول یا ایمیل..."
          className="w-full rounded-xl border border-lborder bg-lcard px-4 py-3 pr-11 text-sm text-ltext outline-none transition placeholder:text-lmuted focus:border-teal-600 dark:border-dborder dark:bg-dcard dark:text-dtext"
        />

        <svg
          className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-lmuted"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="11" cy="11" r="7" />
          <path strokeLinecap="round" d="m20 20-4-4" />
        </svg>

        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-xs text-lmuted hover:text-red-500"
          >
            پاک کردن
          </button>
        )}
      </div>
      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {filters.map((filter) => {
          const selected = activeFilter === filter.value

          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                selected
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-lborder bg-lcard text-lmuted hover:border-teal-600 dark:border-dborder dark:bg-dcard dark:text-dmuted'
              }`}
            >
              {filter.label}
            </button>
          )
        })}
      </div>

      {/* Orders */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-lborder px-5 py-16 text-center dark:border-dborder">
          <div className="mb-4 text-4xl">📦</div>

          <h2 className="font-bold text-ltext dark:text-dtext">سفارشی پیدا نشد</h2>

          <p className="mt-2 text-sm text-lmuted dark:text-dmuted">
            {orders.length === 0
              ? 'هنوز هیچ سفارشی ثبت نکرده‌اید.'
              : 'در این دسته‌بندی سفارشی وجود ندارد.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredOrders.map((order) => {
            const status = getOrderStatus(order.status)

            return (
              <div className="">
                <Offcanvas
                  key={order.id}
                  title={
                    <div className="w-full text-right">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-ltext dark:text-dtext">
                          سفارش #{order.id.toLocaleString('fa-IR')}
                        </span>

                        <span
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="text-xs text-lmuted dark:text-dmuted">
                          {formatOrderDate(order.createdAt)}
                        </span>

                        <span className="font-bold text-ltext dark:text-dtext">
                          {formatPrice(order.amount)}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-lborder pt-3 text-xs dark:border-dborder">
                        <span className="text-lmuted dark:text-dmuted">
                          {order.items.length.toLocaleString('fa-IR')} ردیف محصول
                        </span>

                        <span className="font-semibold text-teal-700 dark:text-teal-400">
                          مشاهده جزئیات سفارش ←
                        </span>
                      </div>
                    </div>
                  }
                  btnStyle="w-full rounded-2xl border border-lborder bg-lcard p-4 text-right transition hover:border-teal-600 hover:shadow-md dark:border-dborder dark:bg-dcard"
                  position="top-0 right-0"
                  size="h-screen max-w-full w-96 border-l-2 border-l-lcard dark:border-l-dcard"
                  openTransition="translate-x-0"
                  closeTransition="translate-x-full"
                  onClose={close}
                >
                  <div className="space-y-2">
                    <Button
                      onClick={() => {
                        setClose(!close)
                      }}
                      type="button"
                      title="close button"
                      variant="close"
                    >
                      <IoClose />
                    </Button>

                    <OrderDetails order={order} />
                  </div>
                </Offcanvas>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
