
'use client'

import { useState } from 'react'
import { useAddresses } from '@payloadcms/plugin-ecommerce/client/react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FaPlus, FaEdit, FaCaretLeft, FaMapMarkerAlt } from 'react-icons/fa'
import { IoClose } from 'react-icons/io5'
import { toast } from 'sonner'

import Offcanvas from '@/components/ui/offcanvas'
import Input from '@/components/ui/input'
import TextArea from '@/components/ui/TextArea'
import { Button } from '@/components/ui/button'
import type { Address } from '@/payload-types'


// اعتبارسنجی اطلاعات آدرس
const addressSchema = z.object({
  title: z.string().trim().min(1, 'عنوان آدرس را وارد کنید.'),
  firstName: z.string().trim().min(1, 'نام را وارد کنید.'),
  lastName: z.string().trim().min(1, 'نام خانوادگی را وارد کنید.'),
  phone: z.string().trim().min(1, 'شماره موبایل را وارد کنید.'),
  addressLine1: z.string().trim().min(1, 'نشانی را وارد کنید.'),
  addressLine2: z.string(),
  city: z.string().trim().min(1, 'شهر را وارد کنید.'),
  state: z.string().trim().min(1, 'استان را وارد کنید.'),
  postalCode: z.string().trim().min(1, 'کد پستی را وارد کنید.'),
  country: z.string(),
})

type AddressFormValues = z.infer<typeof addressSchema>

const defaultValues: AddressFormValues = {
  title: 'منزل',
  firstName: '',
  lastName: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'IR',
}

type AddressManagerProps = {
  mode?: 'settings' | 'checkout'
  selectedAddressID?: number | null
  onSelect?: (address: Address) => void
}

export default function AddressManager({
  mode = 'settings',
  selectedAddressID,
  onSelect,
}: AddressManagerProps) {
  const {
    addresses,
    createAddress,
    updateAddress,
    isLoading,
  } = useAddresses()

  const [showForm, setShowForm] = useState(false)
  const [editingID, setEditingID] = useState<Address['id'] | null>(null)
  const [closeSignal, setCloseSignal] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues,
  })

  // باز کردن فرم ثبت آدرس
  const handleNewAddress = () => {
    if ((addresses?.length ?? 0) >= 2) {
      toast.error('حداکثر دو آدرس می‌توانید ثبت کنید.')
      return
    }
  
    setEditingID(null)
    reset(defaultValues)
    setShowForm(true)
  }

  // باز کردن فرم ویرایش
  const handleEditAddress = (address: Address) => {
    setEditingID(address.id)

    reset({
      title: address.title || 'منزل',
      firstName: address.firstName || '',
      lastName: address.lastName || '',
      phone: address.phone || '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || 'IR',
    })

    setShowForm(true)
  }

  const onSubmit = async (values: AddressFormValues) => {
    try {
      if (editingID !== null) {
        // آدرس قبلی را از لیست پیدا می‌کنیم
        const existingAddress = addresses?.find(
          (address) => address.id === editingID,
        )
  
        if (!existingAddress) {
          throw new Error('آدرس موردنظر پیدا نشد.')
        }
  
        // ویرایش آدرس
        await updateAddress(editingID, values)
  
        // در حالت Checkout اطلاعات جدید را ارسال می‌کنیم
        if (mode === 'checkout') {
          const updatedAddress: Address = {
            ...existingAddress,
            ...values,
            country: 'IR',
          }
  
          onSelect?.(updatedAddress)
        }
  
        toast.success('آدرس با موفقیت ویرایش شد.')
      } else {
        if ((addresses?.length ?? 0) >= 2) {
          toast.error('حداکثر دو آدرس می‌توانید ثبت کنید.')
          return
        }
  
        const created = await createAddress(values as Address)

        if (mode === 'checkout' && created) {
          onSelect?.(created as Address)
        }
  
        toast.success('آدرس جدید با موفقیت ثبت شد.')
      }
  
      setShowForm(false)
      setEditingID(null)
      reset(defaultValues)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'ذخیره آدرس انجام نشد.'
  
      toast.error(message)
    }
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingID(null)
    reset(defaultValues)
  }

  return (
    <Offcanvas
      title={
        <>
          <div className="text-start">
            <p className="font-semibold">آدرس‌های من</p>
            <p className="text-xs text-neutral-500">
              مدیریت آدرس‌های تحویل سفارش
            </p>
          </div>
          <FaCaretLeft />
        </>
      }
      btnStyle="flex w-full items-center justify-between rounded-lg px-3 py-3 duration-300 hover:bg-lcard dark:hover:bg-dcard"
      position="top-0 right-0"
      size="h-screen max-w-full w-full sm:w-[420px] border-l-2 border-l-lcard dark:border-l-dcard"
      openTransition="translate-x-0"
      closeTransition="translate-x-full"
      onClose={closeSignal}
    >
      <div className="flex h-full flex-col">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">
              {showForm
                ? editingID !== null
                  ? 'ویرایش آدرس'
                  : 'افزودن آدرس'
                : 'آدرس‌های من'}
            </h2>

            <p className="mt-1 text-xs text-neutral-500">
              {showForm
                ? 'اطلاعات آدرس خود را وارد کنید.'
                : `تعداد آدرس‌ها: ${addresses?.length ?? 0} از ۲`}
            </p>
          </div>

          <Button
            type="button"
            variant="close"
            title="بستن"
            onClick={() => {
              setShowForm(false)
              setCloseSignal((prev) => !prev)
            }}
          >
            <IoClose />
          </Button>
        </div>

        {/* Loading */}
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-24 animate-pulse rounded-xl bg-lcard dark:bg-dcard" />
            <div className="h-24 animate-pulse rounded-xl bg-lcard dark:bg-dcard" />
          </div>
        ) : showForm ? (

          /* Address Form */
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-1 flex-col"
          >
            <div className="flex-1 space-y-4 overflow-y-auto pb-5">

              <div>
                <Input
                  label
                  title="عنوان آدرس"
                  placeholder="مثلاً منزل یا محل کار"
                  {...register('title')}
                  error={errors.title?.message}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label
                  title="نام"
                  placeholder="نام"
                  {...register('firstName')}
                  error={errors.firstName?.message}
                />

                <Input
                  label
                  title="نام خانوادگی"
                  placeholder="نام خانوادگی"
                  {...register('lastName')}
                  error={errors.lastName?.message}
                />
              </div>

              <Input
                label
                title="شماره موبایل"
                type="tel"
                placeholder="09123456789"
                {...register('phone')}
                error={errors.phone?.message}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label
                  title="استان"
                  placeholder="استان"
                  {...register('state')}
                  error={errors.state?.message}
                />

                <Input
                  label
                  title="شهر"
                  placeholder="شهر"
                  {...register('city')}
                  error={errors.city?.message}
                />
              </div>

              <Input
                label
                title="کد پستی"
                placeholder="کد پستی ۱۰ رقمی"
                {...register('postalCode')}
                error={errors.postalCode?.message}
              />

              <TextArea
                label
                title="نشانی اصلی"
                placeholder="نشانی کامل خود را وارد کنید..."
                rows={4}
                {...register('addressLine1')}
                error={errors.addressLine1?.message}
              />

              <TextArea
                label
                title="نشانی تکمیلی (اختیاری)"
                placeholder="پلاک، واحد، طبقه و..."
                rows={2}
                {...register('addressLine2')}
                error={errors.addressLine2?.message}
              />

            </div>

            {/* Form Actions */}
            <div className="flex gap-3 border-t border-lcard py-4 dark:border-dcard">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 rounded-xl bg-black dark:bg-white text-white dark:text-black px-4 py-3 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting
                  ? 'در حال ذخیره...'
                  : editingID !== null
                    ? 'ذخیره تغییرات'
                    : 'ثبت آدرس'}
              </button>

              <button
                type="button"
                onClick={handleCancel}
                className="rounded-xl border px-5 py-3"
              >
                انصراف
              </button>
            </div>
          </form>

        ) : (

          /* Address List */
          <div className="flex flex-1 flex-col">

            <div className="flex-1 space-y-3 overflow-y-auto">

              {addresses?.map((address) => (
                <div
                  key={address.id}
                  className="rounded-xl border border-lcard p-4 dark:border-dcard"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FaMapMarkerAlt className="" />

                      <h3 className="font-semibold">
                        {address.title || 'آدرس'}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleEditAddress(address)}
                      className="flex items-center gap-2 text-sm "
                    >
                      <FaEdit />
                      ویرایش
                    </button>
                  </div>

                  <div className="mt-3 space-y-2 text-sm text-neutral-500">
                    <p>
                      {address.firstName} {address.lastName}
                    </p>

                    <p>
                      {address.state}، {address.city}
                    </p>

                    <p>{address.addressLine1}</p>

                    {address.addressLine2 && (
                      <p>{address.addressLine2}</p>
                    )}

                    <p>کد پستی: {address.postalCode}</p>

                    <p>تلفن: {address.phone}</p>
                  </div>
                  {mode === 'checkout' && (
  <button
    type="button"
    onClick={() => onSelect?.(address)}
    className={`mt-4 w-full rounded-lg border px-4 py-2 text-sm font-semibold transition ${
      selectedAddressID === address.id
        ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-950'
        : 'border-lcard hover:border-teal-600 dark:border-dcard'
    }`}
  >
    {selectedAddressID === address.id
      ? 'آدرس انتخاب شده'
      : 'انتخاب این آدرس'}
  </button>
)}
                </div>
              ))}

              {!addresses?.length && (
                <div className="flex flex-col items-center justify-center rounded-xl bg-lcard px-4 py-12 text-center dark:bg-dcard">
                  <FaMapMarkerAlt className="mb-4 text-3xl text-neutral-400" />

                  <p className="font-semibold">
                    هنوز آدرسی ثبت نکرده‌اید.
                  </p>

                  <p className="mt-2 text-xs text-neutral-500">
                    برای ثبت سفارش ابتدا یک آدرس اضافه کنید.
                  </p>
                </div>
              )}

            </div>

            {/* Add Address */}
            <div className="border-t border-lcard py-4 dark:border-dcard">
              <button
                type="button"
                onClick={handleNewAddress}
                disabled={(addresses?.length ?? 0) >= 2}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-black dark:bg-white text-white dark:text-black px-4 py-3  duration-200 hover:brightness-75 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FaPlus />
                افزودن آدرس جدید
              </button>

              {(addresses?.length ?? 0) >= 2 && (
                <p className="mt-2 text-center text-xs text-neutral-500">
                  حداکثر تعداد آدرس‌های مجاز ثبت شده است.
                </p>
              )}
            </div>

          </div>
        )}
      </div>
    </Offcanvas>
  )
}
