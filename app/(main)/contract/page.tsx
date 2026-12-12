// app/contract/page.tsx
'use client'

import React, { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { pdf } from '@react-pdf/renderer'
import { contractSchema, type ContractFormData } from '@/lib/validation'
import { getContractTitle } from '@/lib/invoice-labels'
import Input from '@/components/ui/input'
import TextArea from '@/components/ui/TextArea'
import Select from '@/components/ui/Select'
import { ContractPreview } from '@/components/ContractPreview'
import Offcanvas from '@/components/ui/offcanvas'
import { ContractPDF } from '@/lib/ContractPDF'

const contractTypeOptions = [
  { label: 'قرارداد فروش', value: 'sale' },
  { label: 'قرارداد خرید', value: 'purchase' },
  { label: 'قرارداد ضمانت', value: 'guarantee' },
  { label: 'قرارداد امانی', value: 'consignment' },
]

export default function ContractPage() {
  const [saving, setSaving] = useState(false)
  const { register, control, handleSubmit, formState: { errors } } = useForm<ContractFormData>({
    resolver: zodResolver(contractSchema),
    defaultValues: {
      contractType: 'sale',
      partyName: '',
      partyNationalId: '',
      partyEconomicCode: '',
      partyPhone: '',
      partyAddress: '',
      contractTerms: '',
      customerObligations: '',
      warrantyPeriod: '',
      guaranteeAmount: undefined,
      relatedInvoice: '',
    },
  })

  const watched = useWatch({ control }) as ContractFormData
  const isGuarantee = watched?.contractType === 'guarantee'

  const onSubmit = async (data: ContractFormData) => {
    setSaving(true)
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const saved = await res.json()
      const contractNumber = saved?.doc?.contractNumber || data.contractNumber || ''

      let invoice = null
      if (!isGuarantee && data.relatedInvoice) {
        const invRes = await fetch(`/api/invoices/${data.relatedInvoice}`)
        if (invRes.ok) invoice = await invRes.json()
      }

      const blob = await pdf(
        <ContractPDF contract={{ ...data, contractNumber }} invoice={invoice} />
      ).toBlob()

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `contract-${contractNumber || 'new'}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setSaving(false)
    }
  }

  const formBlock = (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <Select label title="نوع قرارداد" options={contractTypeOptions} error={errors.contractType?.message} {...register('contractType')} />

      {!isGuarantee && (
        <Input label title="شناسه فاکتور مرتبط (اختیاری)" placeholder="ID فاکتور" {...register('relatedInvoice')} />
      )}

      <h3 className="font-semibold mt-4">اطلاعات طرفین</h3>
      <Input label title="نام طرف حساب" placeholder="نام شخص یا شرکت" error={errors.partyName?.message} {...register('partyName')} />
      <div className="grid grid-cols-2 gap-2">
        <Input label title="کد ملی / شناسه ملی" placeholder="اختیاری" {...register('partyNationalId')} />
        <Input label title="کد اقتصادی" placeholder="اختیاری" {...register('partyEconomicCode')} />
      </div>
      <Input label title="شماره تماس" placeholder="اختیاری" {...register('partyPhone')} />
      <TextArea label title="آدرس" placeholder="اختیاری" rows={2} {...register('partyAddress')} />

      <h3 className="font-semibold mt-4">متن قرارداد</h3>
      <TextArea label title="شرایط و تعهدات" placeholder="متن کامل قرارداد" rows={6} {...register('contractTerms')} />
      <TextArea label title="تعهدات طرف حساب" placeholder="تعهدات طرف حساب" rows={4} {...register('customerObligations')} />

      {isGuarantee && (
        <>
          <Input label title="مدت ضمانت" placeholder="مثلاً ۱۲ ماه" {...register('warrantyPeriod')} />
          <Input label type="number" title="مبلغ ضمانت (ریال)" placeholder="اختیاری" {...register('guaranteeAmount', { valueAsNumber: true })} />
        </>
      )}

      <button type="submit" disabled={saving} className="px-6 py-2 bg-teal-600 text-white rounded">
        {saving ? 'در حال ذخیره...' : 'ذخیره و دانلود PDF'}
      </button>
    </form>
  )

  return (
    <div dir="rtl" className="max-w-6xl mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">{getContractTitle(watched?.contractType)}</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <div>{formBlock}</div>
        <div className="hidden lg:block sticky top-4 self-start">
          <ContractPreview data={watched as ContractFormData} contractNumber={watched?.contractNumber} />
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
          <ContractPreview data={watched as ContractFormData} contractNumber={watched?.contractNumber} />
        </Offcanvas>
      </div>
    </div>
  )
}