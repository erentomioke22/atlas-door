import type { PaymentAdapter } from '@payloadcms/plugin-ecommerce/types'
import type { PayloadRequest } from 'payload'
import type { Product, Variant } from '@/payload-types'

import {
  normalizePhone,
  toEnDigits,
} from '@/lib/validation'

import { calculateDiscount } from '@/lib/ecommerce/pricing'

type Relation =
  | number
  | string
  | { id: number | string }
  | null
  | undefined

type CartItemLike = {
  product?: Relation
  variant?: Relation
  quantity: number
}

type CODPaymentData = {
  cart: {
    id: number | string
    customer?: Relation
    items?: CartItemLike[]
  }
  currency: string
  customerEmail?: string
  billingAddress?: {
    id?: Relation
  } | null
  shippingAddress?: {
    id?: Relation
  } | null
}
type SafeAddress = {
  title: string
  firstName: string
  lastName: string
  phone: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string
}

type CalculatedItem = {
  productID: number
  variantID?: number
  quantity: number
  originalPrice: number
  discountAmount: number
  finalPrice: number
  discountPercent: number
  discountIsActive: boolean
  productTitle: string
  variantTitle: string
}

type CalculatedTransaction = {
  items: CalculatedItem[]
  originalTotal: number
  discountTotal: number
  finalTotal: number
  snapshot: Record<string, unknown>[]
}

/* -------------------------------------------------------
   Helpers
------------------------------------------------------- */

function getRelationID(value: Relation): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0
      ? value
      : null
  }

  if (typeof value === 'string') {
    const id = Number(value)

    return Number.isSafeInteger(id) && id > 0
      ? id
      : null
  }

  if (value && typeof value === 'object') {
    return getRelationID(value.id)
  }

  return null
}

function getNumericID(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0
      ? value
      : null
  }

  if (typeof value === 'string') {
    const id = Number(value)

    return Number.isSafeInteger(id) && id > 0
      ? id
      : null
  }

  return null
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'خطایی در ثبت سفارش رخ داد.'
}

function normalizeEmail(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().toLowerCase()
    : ''
}

function getVariantDiscount(variant: Variant) {
  return {
    discountEnabled: variant.discountEnabled,
    discountValue: variant.discountValue,
    discountStartDate: variant.discountStartDate,
    discountEndDate: variant.discountEndDate,
  }
}

/* -------------------------------------------------------
   Address validation
------------------------------------------------------- */

function validateAddress(address: SafeAddress): void {
  if (!address.firstName || !address.lastName) {
    throw new Error('نام و نام خانوادگی گیرنده کامل نیست.')
  }

  if (!/^09\d{9}$/.test(address.phone)) {
    throw new Error('شماره تماس آدرس معتبر نیست.')
  }

  if (
    !address.addressLine1 ||
    !address.city ||
    !address.state
  ) {
    throw new Error('اطلاعات نشانی کامل نیست.')
  }

  if (!/^\d{10}$/.test(address.postalCode)) {
    throw new Error('کد پستی باید دقیقاً ۱۰ رقم باشد.')
  }
}

/* -------------------------------------------------------
   Get address from database and verify ownership
------------------------------------------------------- */

async function getVerifiedAddress(
  req: PayloadRequest,
  addressID: number | string,
  userID: number,
): Promise<SafeAddress> {
  const numericAddressID = getNumericID(addressID)

  if (!numericAddressID) {
    throw new Error('شناسه آدرس معتبر نیست.')
  }

  const address = await req.payload.findByID({
    collection: 'addresses',
    id: numericAddressID,
    depth: 0,
    overrideAccess: true,
    req,
  })

  if (!address) {
    throw new Error('آدرس انتخاب‌شده پیدا نشد.')
  }

  // فیلد ارتباط آدرس با کاربر در پروژه: customer_id
  const addressCustomerID = getRelationID(
    address.customer as Relation,
  )

  if (
    !addressCustomerID ||
    addressCustomerID !== userID
  ) {
    throw new Error(
      'شما اجازه استفاده از این آدرس را ندارید.',
    )
  }

  const safeAddress: SafeAddress = {
    title: address.title?.trim() || 'آدرس تحویل',

    firstName: address.firstName?.trim() ?? '',

    lastName: address.lastName?.trim() ?? '',

    phone: normalizePhone(address.phone ?? ''),

    addressLine1: address.addressLine1?.trim() ?? '',

    addressLine2: address.addressLine2?.trim() ?? '',

    city: address.city?.trim() ?? '',

    state: address.state?.trim() ?? '',

    postalCode: toEnDigits(address.postalCode ?? ''),

    country: 'IR',
  }

  validateAddress(safeAddress)

  return safeAddress
}

/* -------------------------------------------------------
   Calculate cart prices on server
------------------------------------------------------- */

async function calculateTransactionItems(
  req: PayloadRequest,
  items: CartItemLike[],
): Promise<CalculatedTransaction> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('سبد خرید شما خالی است.')
  }

  const calculatedItems: CalculatedItem[] = []
  const snapshot: Record<string, unknown>[] = []

  let originalTotal = 0
  let discountTotal = 0
  let finalTotal = 0

  for (const item of items) {
    const productID = getRelationID(item.product)
    const variantID = getRelationID(item.variant)

    if (!productID) {
      throw new Error('اطلاعات محصول نامعتبر است.')
    }

    const quantity = Number(item.quantity)

    if (
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    ) {
      throw new Error('تعداد محصول نامعتبر است.')
    }

    const product = await req.payload.findByID({
      collection: 'products',
      id: productID,
      depth: 0,
      overrideAccess: true,
      req,
    }) as Product

    if (!product) {
      throw new Error('یکی از محصولات سبد خرید پیدا نشد.')
    }

    let selectedItem: Product | Variant = product
    let variantTitle = ''

    if (variantID !== null) {
      const variant = await req.payload.findByID({
        collection: 'variants',
        id: variantID,
        depth: 0,
        overrideAccess: true,
        req,
      }) as Variant & { deletedAt?: string | null }

      if (!variant) {
        throw new Error('یکی از واریانت‌های سبد خرید پیدا نشد.')
      }

      if (variant.deletedAt) {
        throw new Error('یکی از واریانت‌های سبد خرید حذف شده است.')
      }

      const actualProductID = getRelationID(
        variant.product as Relation,
      )

      if (actualProductID !== productID) {
        throw new Error(
          'واریانت انتخاب‌شده متعلق به این محصول نیست.',
        )
      }

      selectedItem = variant
      variantTitle = variant.title || ''
    }

    const originalPrice = Number(
      selectedItem.priceInIRR ?? 0,
    )

    if (
      !Number.isFinite(originalPrice) ||
      originalPrice <= 0
    ) {
      throw new Error(
        `قیمت محصول «${product.title || 'محصول'}» معتبر نیست.`,
      )
    }

    const inventory = selectedItem.inventory

    if (
      inventory === 0 ||
      (
        typeof inventory === 'number' &&
        (
          !Number.isFinite(inventory) ||
          inventory < quantity
        )
      )
    ) {
      throw new Error(
        `موجودی «${variantTitle || product.title || 'محصول'}» کافی نیست. موجودی فعلی: ${inventory}`,
      )
    }

    // تخفیف فقط برای واریانت‌ها محاسبه می‌شود.
    const discount = calculateDiscount(
      originalPrice,
      variantID !== null
        ? getVariantDiscount(selectedItem as Variant)
        : {},
    )

    const lineOriginal =
      discount.originalPrice * quantity

    const lineDiscount =
      discount.discountAmount * quantity

    const lineFinal =
      discount.finalPrice * quantity

    originalTotal += lineOriginal
    discountTotal += lineDiscount
    finalTotal += lineFinal

    const calculatedItem: CalculatedItem = {
      productID,

      ...(variantID !== null ? { variantID } : {}),

      quantity,

      originalPrice: discount.originalPrice,

      discountAmount: discount.discountAmount,

      finalPrice: discount.finalPrice,

      discountPercent: discount.discountPercent,

      discountIsActive: discount.isActive,

      productTitle: product.title || '',

      variantTitle,
    }

    calculatedItems.push(calculatedItem)

    snapshot.push({
      product: productID,

      ...(variantID !== null
        ? { variant: variantID }
        : {}),

      productTitle: product.title || '',

      variantTitle,

      quantity,

      originalPrice: discount.originalPrice,

      discountPercent: discount.discountPercent,

      discountAmount: discount.discountAmount,

      finalPrice: discount.finalPrice,

      lineOriginalTotal: lineOriginal,

      lineDiscountTotal: lineDiscount,

      lineFinalTotal: lineFinal,

      discountIsActive: discount.isActive,
    })
  }

  return {
    items: calculatedItems,
    originalTotal,
    discountTotal,
    finalTotal,
    snapshot,
  }
}

/* -------------------------------------------------------
   COD Adapter
------------------------------------------------------- */

export const codAdapter: PaymentAdapter = {
  name: 'cod',

  label: 'پرداخت در محل',

  group: {
    name: 'cod',
    type: 'group',

    admin: {
      condition: (data) => data?.paymentMethod === 'cod',
    },

    fields: [
      {
        name: 'description',
        type: 'text',
        label: 'روش پرداخت',
        defaultValue: 'پرداخت در محل',
      },
      {
        name: 'shippingAddress',
        type: 'json',
        label: 'آدرس ارسال ذخیره‌شده',
        admin: {
          readOnly: true,
        },
      },
    ],
  },

  /* -----------------------------------------------------
     Step 1: Create transaction
  ----------------------------------------------------- */

  initiatePayment: async ({
    data,
    req,
    transactionsSlug = 'transactions',
  }) => {
    try {
      
const paymentData = data as typeof data & CODPaymentData

const {
  cart,
  currency,
  shippingAddress,
} = paymentData

const addressID = shippingAddress?.id
      // req.payload.logger.info({
      //   msg: 'COD payment data debug',
      //   cartID: cart?.id,
      //   currency,
      //   shippingAddress: paymentData.shippingAddress,
      //   billingAddress: paymentData.billingAddress,
      //   dataKeys: Object.keys(paymentData ?? {}),
      // })

      if (!cart?.id) {
        throw new Error('سبد خرید معتبر نیست.')
      }

      const currentUserID = getRelationID(
        req.user as Relation,
      )
      
      if (!currentUserID) {
        throw new Error('برای ثبت سفارش باید وارد شوید.')
      }
      
      const cartID = getNumericID(cart.id)
      
      if (!cartID) {
        throw new Error('شناسه سبد خرید معتبر نیست.')
      }
      
      // سبد خرید را مستقیماً از دیتابیس دریافت می‌کنیم.
      const verifiedCart = await req.payload.findByID({
        collection: 'carts',
        id: cartID,
        depth: 0,
        overrideAccess: true,
        req,
      })
      
      if (!verifiedCart) {
        throw new Error('سبد خرید پیدا نشد.')
      }
      
      // مالکیت را از اطلاعات واقعی دیتابیس بررسی می‌کنیم.
      const cartCustomerID = getRelationID(
        verifiedCart.customer as Relation,
      )
      
      if (!cartCustomerID) {
        req.payload.logger.error({
          msg: 'Cart has no customer relation',
          cartID,
          currentUserID,
        })
      
        throw new Error(
          'سبد خرید به حساب کاربری شما متصل نیست. لطفاً صفحه را تازه‌سازی کنید.',
        )
      }
      
      if (cartCustomerID !== currentUserID) {
        req.payload.logger.error({
          msg: 'Cart ownership mismatch',
          cartID,
          cartCustomerID,
          currentUserID,
        })
      
        throw new Error('این سبد خرید متعلق به شما نیست.')
      }

      if (!addressID) {
        throw new Error('لطفاً آدرس تحویل را انتخاب کنید.')
      }

      if (currency !== 'IRR') {
        throw new Error('واحد پول پشتیبانی نمی‌شود.')
      }

      // آدرس فقط از دیتابیس خوانده می‌شود.
      const verifiedAddress = await getVerifiedAddress(
        req,
        addressID as number | string,
        currentUserID,
      )

      // ایمیل از حساب کاربری خوانده می‌شود.
      const normalizedEmail = normalizeEmail(
        (req.user as { email?: string | null })?.email,
      )

      if (!normalizedEmail) {
        throw new Error('ایمیل مشتری الزامی است.')
      }

      const cartItems = (
        verifiedCart.items || []
      ) as CartItemLike[]

      const calculated = await calculateTransactionItems(
        req,
        cartItems,
      )

      const transaction = await req.payload.create({
        collection: transactionsSlug as 'transactions',

        overrideAccess: true,

        req,

        data: {
          paymentMethod: 'cod',

          cod: {
            description: 'پرداخت در محل',

            shippingAddress: verifiedAddress,
          },

          billingAddress: verifiedAddress,

          status: 'pending',

          customer: currentUserID,

          customerEmail: normalizedEmail,

          cart: verifiedCart.id,

          currency: 'IRR',

          amount: calculated.finalTotal,

          items: calculated.items.map((item) => ({
            product: item.productID,

            ...(item.variantID !== undefined
              ? { variant: item.variantID }
              : {}),

            quantity: item.quantity,
          })),
        },
      })

      return {
        message: 'تراکنش با موفقیت ایجاد شد.',

        transactionID: transaction.id,

        originalTotal: calculated.originalTotal,

        discountTotal: calculated.discountTotal,

        finalTotal: calculated.finalTotal,
      }
    } catch (error) {
      req.payload.logger.error({
        err: error,
        msg: 'COD initiatePayment failed',
      })

      throw new Error(getErrorMessage(error))
    }
  },

  /* -----------------------------------------------------
     Step 2: Confirm order
  ----------------------------------------------------- */

  confirmOrder: async ({
    data,
    finalizeOrder,
    req,
    transactionsSlug = 'transactions',
  }) => {
    try {
      const transactionID = getNumericID(
        data.transactionID,
      )

      if (!transactionID) {
        throw new Error('شناسه تراکنش معتبر نیست.')
      }

      const transaction = await req.payload.findByID({
        collection: transactionsSlug as 'transactions',

        id: transactionID,

        depth: 1,

        overrideAccess: true,

        req,
      })

      if (!transaction) {
        throw new Error('تراکنش موردنظر پیدا نشد.')
      }

      if (transaction.paymentMethod !== 'cod') {
        throw new Error('روش پرداخت تراکنش معتبر نیست.')
      }

      const currentUserID = getRelationID(
        req.user as Relation,
      )

      if (!currentUserID) {
        throw new Error('برای ثبت سفارش باید وارد شوید.')
      }

      const customerID = getRelationID(
        transaction.customer as Relation,
      )

      if (
        !customerID ||
        customerID !== currentUserID
      ) {
        throw new Error(
          'شما اجازه ثبت این سفارش را ندارید.',
        )
      }

      // آدرس از تراکنش خوانده می‌شود.
      const codData = transaction.cod as
        | Record<string, unknown>
        | null
        | undefined

      const storedAddress = codData?.shippingAddress

      if (
        !storedAddress ||
        typeof storedAddress !== 'object'
      ) {
        throw new Error('آدرس ارسال تراکنش معتبر نیست.')
      }

      const shippingAddress =
        storedAddress as SafeAddress

      validateAddress(shippingAddress)

      // اگر تراکنش قبلاً موفق شده باشد،
      // سفارش قبلی برگردانده می‌شود.
      if (transaction.status === 'succeeded') {
        const existingOrderID = getRelationID(
          transaction.order as Relation,
        )

        if (!existingOrderID) {
          throw new Error(
            'سفارش نهایی این تراکنش پیدا نشد.',
          )
        }

        return {
          message: 'این سفارش قبلاً ثبت شده است.',

          orderID: existingOrderID,

          transactionID: transaction.id,
        }
      }

      if (transaction.status !== 'pending') {
        throw new Error(
          'وضعیت تراکنش برای ثبت سفارش معتبر نیست.',
        )
      }

      if (!transaction.items?.length) {
        throw new Error('اقلام تراکنش پیدا نشدند.')
      }

      // بررسی مجدد قیمت، تخفیف و موجودی
      const calculated = await calculateTransactionItems(
        req,
        transaction.items as CartItemLike[],
      )

      if (
        calculated.finalTotal !== Number(transaction.amount)
      ) {
        throw new Error(
          'قیمت یا تخفیف محصولات تغییر کرده است. لطفاً سبد خرید را به‌روزرسانی کنید و دوباره سفارش دهید.',
        )
      }

      const orderItems = calculated.items.map((item) => ({
        product: item.productID,

        ...(item.variantID !== undefined
          ? { variant: item.variantID }
          : {}),

        quantity: item.quantity,
      }))

      const order = await finalizeOrder({
        transactionID: transaction.id,

        orderData: {
          items: orderItems,

          customer: customerID,

          customerEmail: transaction.customerEmail,

          shippingAddress,

          amount: calculated.finalTotal,

          currency: 'IRR',

          status: 'processing',

          originalTotal: calculated.originalTotal,

          discountTotal: calculated.discountTotal,

          discountFinalTotal: calculated.finalTotal,

          discountSnapshot: calculated.snapshot,
        },
      })

      const orderID = getNumericID(order.id)

      if (!orderID) {
        throw new Error(
          'شناسه سفارش نهایی معتبر نیست.',
        )
      }

      return {
        message: 'سفارش شما با موفقیت ثبت شد.',

        orderID,

        transactionID: transaction.id,
      }
    } catch (error) {
      req.payload.logger.error({
        err: error,
        msg: 'COD confirmOrder failed',
      })

      throw new Error(getErrorMessage(error))
    }
  },
}
