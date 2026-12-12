// components/ContractPreview.tsx
'use client'
import React from 'react'
import type { ContractFormData } from '@/lib/validation'
import { getContractTitle } from '@/lib/invoice-labels'

export const ContractPreview = ({
  data,
  contractNumber,
}: {
  data: ContractFormData
  contractNumber?: string
}) => (
  <div dir="rtl" className="bg-white text-black border rounded-xl p-4 text-sm space-y-3">
    <div className="flex justify-between border-b pb-2 border-teal-600">
      <div>
        <p className="text-lg font-bold text-teal-600">{getContractTitle(data.contractType)}</p>
        <p>شماره: {contractNumber || data.contractNumber || '—'}</p>
      </div>
      <p className="font-bold">فروشگاه شیشه سکوریت اطلس</p>
    </div>

    <div className="space-y-1">
      <p><span className="font-bold">طرف حساب: </span>{data.partyName || '—'}</p>
      {data.partyNationalId && <p><span className="font-bold">کد ملی/شناسه ملی: </span>{data.partyNationalId}</p>}
      {data.partyEconomicCode && <p><span className="font-bold">کد اقتصادی: </span>{data.partyEconomicCode}</p>}
      {data.partyPhone && <p><span className="font-bold">تلفن: </span>{data.partyPhone}</p>}
      {data.partyAddress && <p><span className="font-bold">آدرس: </span>{data.partyAddress}</p>}
    </div>

    {data.warrantyPeriod && (
      <div>
        <p className="font-bold text-teal-600">مدت ضمانت</p>
        <p>{data.warrantyPeriod}</p>
      </div>
    )}

    {data.guaranteeAmount != null && (
      <div>
        <p className="font-bold text-teal-600">مبلغ ضمانت</p>
        <p>{data.guaranteeAmount.toLocaleString('fa-IR')} ریال</p>
      </div>
    )}

    {data.customerObligations && (
      <div>
        <p className="font-bold text-teal-600">تعهدات طرف حساب</p>
        <p className="whitespace-pre-line">{data.customerObligations}</p>
      </div>
    )}

    {data.contractTerms && (
      <div>
        <p className="font-bold text-teal-600">شرایط و تعهدات</p>
        <p className="whitespace-pre-line">{data.contractTerms}</p>
      </div>
    )}

    {data.contractType !== 'guarantee' && data.relatedInvoice && (
      <p className="text-xs text-gray-500">فاکتور مرتبط: {data.relatedInvoice}</p>
    )}

    <div className="flex justify-between border-t pt-2 border-teal-600 mt-4">
      <span>امضای فروشنده</span>
      <span>امضای طرف حساب</span>
    </div>
  </div>
)