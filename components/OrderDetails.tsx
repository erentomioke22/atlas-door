
'use client'

import type { OrderCardData } from './pages/orderPage'
import {
  formatOrderDate,
  formatPrice,
  getOrderStatus,
} from './pages/orderPage'

type Props = {
  order: OrderCardData
}

export default function OrderDetails({ order }: Props) {
  const status = getOrderStatus(order.status)
  const address = order.shippingAddress

  return (
    <div className="space-y-7 pb-8" dir="rtl">
      {/* Header */}
      <div className="border-b border-lborder pb-5 dark:border-dborder">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-lmuted dark:text-dmuted">
              جزئیات سفارش
            </p>

            <h2 className="mt-1 text-xl font-bold text-ltext dark:text-dtext">
              سفارش #{order.id.toLocaleString('fa-IR')}
            </h2>
          </div>

          <span
            className={`rounded-lg px-3 py-2 text-xs font-semibold ${status.className}`}
          >
            {status.label}
          </span>
        </div>

        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-lmuted dark:text-dmuted">
              تاریخ ثبت سفارش
            </span>

            <span className="font-medium text-ltext dark:text-dtext">
              {formatOrderDate(order.createdAt)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-lmuted dark:text-dmuted">
              شماره سفارش
            </span>

            <span className="font-medium text-ltext dark:text-dtext">
              {order.id.toLocaleString('fa-IR')}
            </span>
          </div>
        </div>
      </div>

      {/* Products */}
      <section>
        <h3 className="mb-4 font-bold text-ltext dark:text-dtext">
          محصولات سفارش
        </h3>

        {order.items.length === 0 ? (
          <p className="rounded-xl bg-lcard p-4 text-sm text-lmuted dark:bg-dcard dark:text-dmuted">
            اطلاعات محصولات این سفارش موجود نیست.
          </p>
        ) : (
          <div className="space-y-3">
            {order.items.map((item, index) => (
              <div
                key={item.id || `${item.productID}-${index}`}
                className="rounded-xl border border-lborder p-4 dark:border-dborder"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-ltext dark:text-dtext">
                      {item.productTitle}
                    </p>

                    <p className="mt-2 text-xs text-lmuted dark:text-dmuted">
                      شناسه محصول: {item.productID ?? 'نامشخص'}
                    </p>

                    {item.variantID !== null && (
                      <p className="mt-1 text-xs text-lmuted dark:text-dmuted">
                        شناسه تنوع: {item.variantID}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0 rounded-lg bg-lcard px-3 py-2 text-sm dark:bg-dcard">
                    <span className="text-lmuted dark:text-dmuted">
                      تعداد:
                    </span>

                    <span className="mr-1 font-bold text-ltext dark:text-dtext">
                      {item.quantity.toLocaleString('fa-IR')}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Price Summary */}
      <section>
        <h3 className="mb-4 font-bold text-ltext dark:text-dtext">
          خلاصه پرداخت
        </h3>

        <div className="space-y-3 rounded-xl bg-lcard p-4 dark:bg-dcard">
          {order.originalTotal !== null && (
            <div className="flex justify-between gap-3 text-sm">
              <span className="text-lmuted dark:text-dmuted">
                مبلغ اولیه
              </span>

              <span className="text-ltext dark:text-dtext">
                {formatPrice(order.originalTotal)}
              </span>
            </div>
          )}

          {order.discountTotal !== null &&
            order.discountTotal > 0 && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-lmuted dark:text-dmuted">
                  تخفیف
                </span>

                <span className="font-medium text-green-600">
                  {formatPrice(order.discountTotal)}
                </span>
              </div>
            )}

          <div className="flex justify-between gap-3 border-t border-lborder pt-3 dark:border-dborder">
            <span className="font-bold text-ltext dark:text-dtext">
              مبلغ نهایی
            </span>

            <span className="font-bold text-teal-700 dark:text-teal-400">
              {formatPrice(
                order.discountFinalTotal ?? order.amount,
              )}
            </span>
          </div>
        </div>
      </section>

      {/* Shipping Address */}
      <section>
        <h3 className="mb-4 font-bold text-ltext dark:text-dtext">
          آدرس تحویل
        </h3>

        {address ? (
          <div className="space-y-3 rounded-xl border border-lborder p-4 dark:border-dborder">
            <div>
              <p className="text-xs text-lmuted dark:text-dmuted">
                تحویل گیرنده
              </p>

              <p className="mt-1 font-medium text-ltext dark:text-dtext">
                {`${address.firstName} ${address.lastName}`.trim() || 'ثبت نشده'}
              </p>
            </div>

            <div>
              <p className="text-xs text-lmuted dark:text-dmuted">
                شماره تماس
              </p>

              <p className="mt-1 text-sm text-ltext dark:text-dtext">
                {address.phone || 'ثبت نشده'}
              </p>
            </div>

            <div>
              <p className="text-xs text-lmuted dark:text-dmuted">
                نشانی
              </p>

              <p className="mt-1 text-sm leading-7 text-ltext dark:text-dtext">
                {[address.state, address.city, address.addressLine1, address.addressLine2]
                  .filter(Boolean)
                  .join('، ') || 'ثبت نشده'}
              </p>
            </div>

            {address.postalCode && (
              <div>
                <p className="text-xs text-lmuted dark:text-dmuted">
                  کد پستی
                </p>

                <p className="mt-1 text-sm text-ltext dark:text-dtext">
                  {address.postalCode}
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-xl bg-lcard p-4 text-sm text-lmuted dark:bg-dcard dark:text-dmuted">
            اطلاعات آدرس تحویل ثبت نشده است.
          </p>
        )}
      </section>

      {/* Customer Email */}
      {order.customerEmail && (
        <section>
          <h3 className="mb-3 font-bold text-ltext dark:text-dtext">
            اطلاعات مشتری
          </h3>

          <div className="rounded-xl border border-lborder p-4 text-sm dark:border-dborder">
            <p className="text-lmuted dark:text-dmuted">
              ایمیل:
            </p>

            <p className="mt-1 break-all text-ltext dark:text-dtext">
              {order.customerEmail}
            </p>
          </div>
        </section>
      )}
    </div>
  )
}
