// app/invoice/page.tsx
'use client'

import React, { useState } from 'react'
import { useForm, useFieldArray, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { pdf } from '@react-pdf/renderer'
import { InvoicePDF } from '@/lib/InvoicePDF'
import { invoiceSchema, type InvoiceFormData } from '@/lib/validation'
import { getInvoiceTitle } from '@/lib/invoice-labels'
import Input from '@/components/ui/input'
import TextArea from '@/components/ui/TextArea'
import Select from '@/components/ui/Select'
import { InvoicePreview } from '@/components/InvoicePreview'
import Offcanvas from '@/components/ui/offcanvas'

const defaultItem = { description: '', notes: '', quantity: 1, unit: '', unitPrice: 0 }

const typeOptions = [
  { label: 'پیش‌فاکتور', value: 'proforma' },
  { label: 'فاکتور فروش', value: 'sale' },
  { label: 'فاکتور خرید', value: 'purchase' },
  { label: 'برگشت خرید', value: 'purchase_return' },
  { label: 'برگشت فروش', value: 'sale_return' },
  { label: 'ضایعات', value: 'scrap' },
  { label: 'امانی', value: 'consignment' },
]

const unitOptions = [
  { label: 'متر مربع', value: 'متر مربع' },
  { label: 'عدد', value: 'عدد' },
  { label: 'متر طول', value: 'متر طول' },
]

export default function InvoicePage() {
  const [saving, setSaving] = useState(false)
  const { register, control, handleSubmit, formState: { errors } } = useForm<InvoiceFormData>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      type: 'sale',
      customerName: '',
      items: [defaultItem],
      contract: '',
    },
  })

  const { fields, append, remove, move } = useFieldArray({ control, name: 'items' })
  const watched = useWatch({ control }) as InvoiceFormData
  const items = watched?.items || []
  const total = items.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0),
    0
  )

  const onSubmit = async (data: InvoiceFormData) => {
    setSaving(true)
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, total }),
      })
      const saved = await res.json()
      const invoiceNumber = saved?.doc?.invoiceNumber || data.invoiceNumber || ''
      const blob = await pdf(<InvoicePDF data={{ ...data, total, invoiceNumber }} />).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `invoice-${invoiceNumber || 'new'}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setSaving(false)
    }
  }

  const formBlock = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <Select label title="نوع سند" options={typeOptions} error={errors.type?.message} {...register('type')} />
      <Input label title="نام مشتری" placeholder="نام مشتری" error={errors.customerName?.message} {...register('customerName')} />
      <Input label title="شماره تماس" placeholder="اختیاری" {...register('customerPhone')} />
      <Input label type="date" title="تاریخ" {...register('date')} />
      <Input label title="شناسه قرارداد مرتبط (اختیاری)" placeholder="ID قرارداد" {...register('contract')} />

      <h3 className="font-semibold mt-4">اقلام</h3>
      {fields.map((field, i) => (
        <div key={field.id} className="border p-3 rounded-xl space-y-2">
          <Input label title="شرح" placeholder="شرح کالا" error={errors.items?.[i]?.description?.message} {...register(`items.${i}.description`)} />
          <TextArea label title="توضیحات (اختیاری)" placeholder="توضیحات این قلم" rows={2} {...register(`items.${i}.notes`)} />
          <div className="grid grid-cols-2 gap-2">
            <Input label type="number" title="تعداد" error={errors.items?.[i]?.quantity?.message} {...register(`items.${i}.quantity`, { valueAsNumber: true })} />
            <Select label title="واحد" options={unitOptions} placeholder="انتخاب واحد" {...register(`items.${i}.unit`)} />
          </div>
          <Input label type="number" title="قیمت واحد" error={errors.items?.[i]?.unitPrice?.message} {...register(`items.${i}.unitPrice`, { valueAsNumber: true })} />
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="px-2 py-1 border rounded">↑</button>
            <button type="button" onClick={() => move(i, i + 1)} disabled={i === fields.length - 1} className="px-2 py-1 border rounded">↓</button>
            <button type="button" onClick={() => remove(i)} className="px-2 py-1 border rounded text-red-500">حذف</button>
          </div>
        </div>
      ))}
      {errors.items?.root && <p className="text-red-500 text-sm">{errors.items.root.message}</p>}
      <button type="button" onClick={() => append(defaultItem)} className="px-3 py-1 border rounded">+ افزودن قلم</button>

      <p className="font-bold">جمع: {total.toLocaleString('fa-IR')} ریال</p>
      <button type="submit" disabled={saving} className="px-6 py-2 bg-teal-600 text-white rounded">
        {saving ? 'در حال ذخیره...' : 'ذخیره و دانلود PDF'}
      </button>
    </form>
  )

  return (
    <div dir="rtl" className="max-w-6xl mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">{getInvoiceTitle(watched?.type)}</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <div>{formBlock}</div>
        <div className="hidden lg:block sticky top-4 self-start">
          <InvoicePreview data={watched as InvoiceFormData} total={total} invoiceNumber={watched?.invoiceNumber} />
        </div>
      </div>
      <div className="lg:hidden fixed bottom-4 left-4 z-50">
        <Offcanvas
          title={<span className="px-4 py-2 bg-teal-600 text-white rounded-full">پیش‌نمایش</span>}
          position="bottom-0 right-0"
          size="w-full h-[80vh]"
          openTransition="translate-y-0"
          closeTransition="translate-y-full"
        >
          <InvoicePreview data={watched as InvoiceFormData} total={total} invoiceNumber={watched?.invoiceNumber} />
        </Offcanvas>
      </div>
    </div>
  )
}