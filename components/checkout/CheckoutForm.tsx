'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

import {
  usePayments,
  useCart,
} from '@payloadcms/plugin-ecommerce/client/react'

import type { Address } from '@/payload-types'
import AddressManager from '../setting/AddressManager'
import { normalizePhone, toEnDigits } from '@/lib/validation'
import { toast } from 'sonner'

type Props = {
  user: {
    id?: string | null
    name?: string | null
    email?: string | null
    phone?: string | null
  }

  onBeforeCheckout: () => Promise<boolean>
}

const checkoutSchema = z.object({
  addressID: z.union([
    z.string().min(1, 'لطفاً آدرس تحویل را انتخاب کنید.'),
    z.number().int().positive(),
  ]),
})

type CheckoutValues = z.infer<typeof checkoutSchema>

function getErrorMessage(error: unknown): string {
  if (
    error instanceof Error &&
    /[\u0600-\u06FF]/.test(error.message)
  ) {
    return error.message
  }

  return 'خطایی در ثبت سفارش رخ داد. لطفاً دوباره تلاش کنید.'
}

function validateSelectedAddress(address: Address): string | null {
  const firstName = address.firstName?.trim() ?? ''
  const lastName = address.lastName?.trim() ?? ''
  const phone = normalizePhone(address.phone ?? '')
  const addressLine1 = address.addressLine1?.trim() ?? ''
  const city = address.city?.trim() ?? ''
  const state = address.state?.trim() ?? ''
  const postalCode = toEnDigits(address.postalCode ?? '')

  if (!firstName) {
    return 'نام گیرنده در آدرس ثبت نشده است.'
  }

  if (!lastName) {
    return 'نام خانوادگی گیرنده در آدرس ثبت نشده است.'
  }

  if (!/^09\d{9}$/.test(phone)) {
    return 'شماره موبایل گیرنده معتبر نیست.'
  }

  if (!addressLine1) {
    return 'نشانی تحویل سفارش کامل نیست.'
  }

  if (!city || !state) {
    return 'استان و شهر آدرس باید مشخص باشند.'
  }

  if (!/^\d{10}$/.test(postalCode)) {
    return 'کد پستی باید دقیقاً ۱۰ رقم باشد.'
  }

  return null
}

export function CheckoutForm({
  user,
  onBeforeCheckout,
}: Props) {
  const router = useRouter()

  const {
    initiatePayment,
    confirmOrder,
    isLoading,
  } = usePayments()

  const { clearCart, cart } = useCart()

  const [selectedAddress, setSelectedAddress] =
    useState<Address | null>(null)

  const [serverError, setServerError] = useState('')
  const [preparing, setPreparing] = useState(false)

  const submittingRef = useRef(false)

  const {
    handleSubmit,
    setValue,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      addressID: '',
    },
    mode: 'onSubmit',
  })

  const busy =
  isSubmitting ||
  submittingRef.current ||
  isLoading ||
  preparing

  const handleAddressSelect = (address: Address) => {
    setSelectedAddress(address)

    setValue('addressID', address.id, {
      shouldValidate: true,
      shouldDirty: true,
    })

    setServerError('')
  }

  const onSubmit = async (values: CheckoutValues) => {
    if (submittingRef.current) return
  
    if (!user.id) {
      setServerError('اطلاعات حساب کاربری معتبر نیست.')
      return
    }
  
    if (!selectedAddress) {
      setServerError('لطفاً آدرس تحویل سفارش را انتخاب کنید.')
      return
    }
  
    if (
      String(selectedAddress.id) !== String(values.addressID)
    ) {
      setServerError('آدرس انتخاب‌شده معتبر نیست.')
      return
    }
  
    const addressError = validateSelectedAddress(selectedAddress)
  
    if (addressError) {
      setServerError(addressError)
      return
    }
  
    if (!cart?.items?.length) {
      setServerError('سبد خرید شما خالی است.')
      return
    }
  
    submittingRef.current = true
    setPreparing(true)
    setServerError('')
  
    try {
      // مرحله اول: بررسی مجدد موجودی از دیتابیس
      const canContinue = await onBeforeCheckout()
  
      if (!canContinue) {
        setServerError(
          'موجودی یا تعداد بعضی محصولات تغییر کرده است. لطفاً سبد خرید را بررسی کنید و دوباره سفارش دهید.',
        )
        return
      }
  
      // مرحله دوم: ایجاد تراکنش
      const paymentResult = await initiatePayment('cod', {
        additionalData: {
          billingAddress: selectedAddress,
          shippingAddress: selectedAddress,
        },
      })
  
      const transactionID = (
        paymentResult as {
          transactionID?: number | string
        }
      )?.transactionID
  
      if (!transactionID) {
        throw new Error('شناسه تراکنش از سرور دریافت نشد.')
      }
  
      // مرحله سوم: نهایی‌سازی سفارش
      const result = await confirmOrder('cod', {
        additionalData: {
          transactionID,
        },
      })
  
      const orderResult = result as {
        id?: number | string
        orderID?: number | string
      }
  
      const orderID =
        orderResult.orderID ?? orderResult.id
  
      if (!orderID) {
        throw new Error('شناسه سفارش نهایی دریافت نشد.')
      }
  
      toast.success('سفارش شما با موفقیت ثبت شد.')
  
      // پاک کردن سبد پس از ثبت موفق سفارش
      try {
        await clearCart()
      } catch (error) {
        console.error('Clear cart failed:', error)
  
        toast.error(
          'سفارش ثبت شد، اما پاک‌کردن سبد خرید ناموفق بود.',
        )
      }
  
      router.replace('/account/orders')
      router.refresh()
    } catch (error) {
      console.error('Checkout failed:', error)
      setServerError(getErrorMessage(error))
    } finally {
      submittingRef.current = false
      setPreparing(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-bold">
          آدرس تحویل سفارش
        </h2>

        <AddressManager
          mode="checkout"
          selectedAddressID={selectedAddress?.id ?? null}
          onSelect={handleAddressSelect}
        />

        {errors.addressID && (
          <p className="text-sm text-red-600">
            {errors.addressID.message}
          </p>
        )}

        {selectedAddress && (
          <div className="rounded-xl border border-teal-600/40 bg-teal-50/50 p-4 text-sm dark:bg-teal-950/20">
            <p className="font-semibold">
              {selectedAddress.title}
            </p>

            <p className="mt-2">
              {selectedAddress.firstName}{' '}
              {selectedAddress.lastName}
            </p>

            <p>
              {selectedAddress.state}،{' '}
              {selectedAddress.city}
            </p>

            <p>{selectedAddress.addressLine1}</p>

            <p>
              تلفن: {selectedAddress.phone}
            </p>
          </div>
        )}
      </section>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-8"
      >


        <section className="space-y-3">
          <h2 className="text-lg font-bold">
            روش پرداخت
          </h2>

          <div className="rounded-xl border border-teal-600 bg-teal-50/50 p-4">
            <div className="flex items-center gap-3">
              <input
                type="radio"
                checked
                readOnly
                aria-label="پرداخت در محل"
              />

              <div>
                <p className="font-semibold">
                  پرداخت در محل
                </p>

                <p className="text-sm text-gray-500">
                  پرداخت هنگام تحویل سفارش
                </p>
              </div>
            </div>
          </div>
        </section>

        {serverError && (
  <div
    role="alert"
    className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-700"
  >
    {serverError}
  </div>
)}

<button
  type="submit"
  disabled={busy || !selectedAddress}
  className="w-full rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
>
  {preparing
    ? 'در حال بررسی موجودی و قیمت محصولات...'
    : isLoading || isSubmitting
      ? 'در حال ثبت سفارش...'
      : 'ثبت نهایی سفارش'}
</button>

        <p className="text-xs leading-6 text-gray-500">
          قیمت و موجودی محصولات هنگام ثبت سفارش در سرور
          مجدداً بررسی می‌شوند.
        </p>
      </form>
    </div>
  )
}
