
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getPayload } from '@/lib/payload'
import { getServerSession } from '@/lib/get-session'
import OrderPage from '@/components/pages/orderPage'

export const metadata: Metadata = {
  title: 'سفارشات من | اطلس در',
  description: 'مشاهده و پیگیری سفارشات',
  robots: {
    index: false,
    follow: false,
  },
}

export default async function Page() {
  const session = await getServerSession()

  if (!session?.user?.email) {
    redirect('/')
  }

  const payload = await getPayload()

  // پیدا کردن کاربر متناظر در کالکشن Payload
  const users = await payload.find({
    collection: 'users',
    where: {
      email: {
        equals: session.user.email,
      },
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const currentUser = users.docs[0]

  if (!currentUser) {
    return (
      <div className="container mx-auto max-w-7xl px-5 py-20 text-center">
        <p>اطلاعات حساب کاربری شما پیدا نشد.</p>
      </div>
    )
  }

  // دریافت سفارش‌های همین کاربر
  const result = await payload.find({
    collection: 'orders',
    where: {
      customer: {
        equals: currentUser.id,
      },
    },
    sort: '-createdAt',
    limit: 100,
    depth: 2,
    overrideAccess: true,
  })

  // تبدیل داده‌ها به ساختار ساده و قابل ارسال به Client Component
  const orders = result.docs.map((order) => ({
    id: order.id,
    status: order.status ?? null,
    amount: order.amount ?? 0,
    currency: order.currency ?? 'IRR',
    originalTotal: order.originalTotal ?? null,
    discountTotal: order.discountTotal ?? null,
    discountFinalTotal: order.discountFinalTotal ?? null,
    customerEmail: order.customerEmail ?? null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,

    shippingAddress: order.shippingAddress
      ? {
          firstName: order.shippingAddress.firstName ?? '',
          lastName: order.shippingAddress.lastName ?? '',
          phone: order.shippingAddress.phone ?? '',
          addressLine1: order.shippingAddress.addressLine1 ?? '',
          addressLine2: order.shippingAddress.addressLine2 ?? '',
          city: order.shippingAddress.city ?? '',
          state: order.shippingAddress.state ?? '',
          postalCode: order.shippingAddress.postalCode ?? '',
          country: order.shippingAddress.country ?? '',
        }
      : null,

    items: (order.items ?? []).map((item) => {
      const product =
        typeof item.product === 'object' && item.product !== null
          ? item.product
          : null

      const variant =
        typeof item.variant === 'object' && item.variant !== null
          ? item.variant
          : null

      return {
        id: item.id ?? '',
        quantity: item.quantity,
        productTitle: product?.title ?? 'محصول حذف‌شده',
        productID: product?.id ?? null,
        variantID: variant?.id ?? null,
      }
    }),
  }))

  return (
    <div className="container mx-auto max-w-7xl px-5 py-10">
      <OrderPage orders={orders} />
    </div>
  )
}

 