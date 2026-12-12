
'use client'

import { useState } from 'react'
import { useAddresses } from '@payloadcms/plugin-ecommerce/client/react'
import type { Address } from '@/payload-types'

type Props = {
  selectedAddressID: number | null
  onSelect: (address: Address) => void
}

const emptyAddress = {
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

export function AddressSelector({
  selectedAddressID,
  onSelect,
}: Props) {
  const {
    addresses,
    createAddress,
    updateAddress,
    isLoading,
  } = useAddresses()

  const [showForm, setShowForm] = useState(false)
  const [editingID, setEditingID] = useState<number | null>(null)
  const [form, setForm] = useState(emptyAddress)
  const [error, setError] = useState('')

  const startNewAddress = () => {
    setEditingID(null)
    setForm(emptyAddress)
    setShowForm(true)
    setError('')
  }

  const startEdit = (address: Address) => {
    setEditingID(address.id)
    setForm({
      title: address.title || 'منزل',
      firstName: address.firstName || '',
      lastName: address.lastName || '',
      phone: address.phone || '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: 'IR',
    })
    setShowForm(true)
    setError('')
  }

  const handleChange = (
    field: keyof typeof emptyAddress,
    value: string,
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('نام و نام خانوادگی را وارد کنید.')
      return
    }

    if (!form.phone.trim() || !form.addressLine1.trim()) {
      setError('شماره تماس و نشانی الزامی هستند.')
      return
    }

    if (!form.city.trim() || !form.postalCode.trim()) {
      setError('شهر و کد پستی را وارد کنید.')
      return
    }

    try {
      if (editingID !== null) {
        await updateAddress(editingID, form)
        const existing = addresses?.find((a) => a.id === editingID)
        if (existing) onSelect({ ...existing, ...form } as Address)
      } else {
        if ((addresses?.length || 0) >= 2) {
          setError('حداکثر دو آدرس می‌توانید ثبت کنید.')
          return
        }
        const created = (await createAddress(form as Address)) as unknown
        if (created && typeof created === 'object') {
          onSelect(created as Address)
        }
      }
    
      setShowForm(false)
      setEditingID(null)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ذخیره آدرس انجام نشد.',
      )
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">آدرس تحویل سفارش</h2>

        <button
          type="button"
          onClick={startNewAddress}
          disabled={isLoading || (addresses?.length || 0) >= 2}
          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
        >
          افزودن آدرس
        </button>
      </div>

      <div className="grid gap-3">
        {addresses?.map((address) => (
          <div
            key={address.id}
            className={`rounded-xl border p-4 ${
              selectedAddressID === address.id
                ? 'border-teal-600 bg-teal-50/50'
                : 'border-gray-200'
            }`}
          >
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="selectedAddress"
                checked={selectedAddressID === address.id}
                onChange={() => onSelect(address)}
                className="mt-1"
              />

              <span className="flex-1">
                <span className="block font-semibold">
                  {address.title || 'آدرس'}
                </span>

                <span className="mt-1 block text-sm text-gray-600">
                  {address.firstName} {address.lastName}
                </span>

                <span className="mt-1 block text-sm text-gray-600">
                  {address.state}، {address.city}، {address.addressLine1}
                </span>

                <span className="mt-1 block text-sm text-gray-600">
                  کد پستی: {address.postalCode}
                </span>

                <span className="mt-1 block text-sm text-gray-600">
                  {address.phone}
                </span>
              </span>
            </label>

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => startEdit(address)}
                className="text-sm text-teal-700"
              >
                ویرایش آدرس
              </button>
            </div>
          </div>
        ))}

        {!addresses?.length && (
          <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
            هنوز آدرسی ثبت نکرده‌اید.
          </p>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border p-4"
        >
          <h3 className="font-semibold">
            {editingID ? 'ویرایش آدرس' : 'ثبت آدرس جدید'}
          </h3>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                ['title', 'عنوان آدرس'],
                ['firstName', 'نام'],
                ['lastName', 'نام خانوادگی'],
                ['phone', 'شماره موبایل'],
                ['state', 'استان'],
                ['city', 'شهر'],
                ['postalCode', 'کد پستی'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="space-y-1">
                <span className="text-sm">{label}</span>
                <input
                  value={form[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  className="w-full rounded-lg border px-3 py-2"
                />
              </label>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="text-sm">نشانی</span>
            <textarea
              value={form.addressLine1}
              onChange={(e) =>
                handleChange('addressLine1', e.target.value)
              }
              rows={3}
              className="w-full rounded-lg border px-3 py-2"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-sm">نشانی تکمیلی (اختیاری)</span>
            <input
              value={form.addressLine2}
              onChange={(e) =>
                handleChange('addressLine2', e.target.value)
              }
              className="w-full rounded-lg border px-3 py-2"
            />
          </label>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-lg bg-teal-700 px-4 py-2 text-white disabled:opacity-50"
            >
              {isLoading ? 'در حال ذخیره...' : 'ذخیره آدرس'}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border px-4 py-2"
            >
              انصراف
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
