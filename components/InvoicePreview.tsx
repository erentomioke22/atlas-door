// components/InvoicePreview.tsx
'use client'
import React from 'react'
import type { InvoiceFormData } from '@/lib/validation'
import { getInvoiceTitle } from '@/lib/invoice-labels'

export const InvoicePreview = ({
  data,
  total,
  invoiceNumber,
}: {
  data: InvoiceFormData
  total: number
  invoiceNumber?: string
}) => (
  <div dir="rtl" className="bg-white text-black border rounded-xl p-4 text-sm space-y-3">
    <div className="flex justify-between border-b pb-2 border-teal-600">
      <div>
        <p className="text-lg font-bold text-teal-600">{getInvoiceTitle(data.type)}</p>
        <p>شماره: {invoiceNumber || '—'}</p>
      </div>
      <p className="font-bold">فروشگاه شیشه سکوریت اطلس</p>
    </div>
    <p><span className="font-bold">طرف حساب: </span>{data.customerName || '—'}</p>
    {data.customerPhone && <p><span className="font-bold">تماس: </span>{data.customerPhone}</p>}
    {data.date && <p><span className="font-bold">تاریخ: </span>{data.date}</p>}

    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="bg-teal-50 text-right">
          <th className="p-1 border-b border-teal-600">شرح</th>
          <th className="p-1 border-b border-teal-600">تعداد</th>
          <th className="p-1 border-b border-teal-600">واحد</th>
          <th className="p-1 border-b border-teal-600">قیمت</th>
          <th className="p-1 border-b border-teal-600">جمع</th>
          <th className="p-1 border-b border-teal-600">توضیحات</th>
        </tr>
      </thead>
      <tbody>
        {data.items?.map((item, i) => (
          <tr key={i} className="border-b border-gray-200">
            <td className="p-1">{item.description || '—'}</td>
            <td className="p-1 text-center">{item.quantity}</td>
            <td className="p-1 text-center">{item.unit || '—'}</td>
            <td className="p-1 text-left">{(item.unitPrice || 0).toLocaleString('fa-IR')}</td>
            <td className="p-1 text-left">{((item.quantity || 0) * (item.unitPrice || 0)).toLocaleString('fa-IR')}</td>
            <td className="p-1 text-gray-500">{item.notes || '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="font-bold text-teal-600 border-t pt-2 border-teal-600">
      مبلغ کل: {total.toLocaleString('fa-IR')} ریال
    </p>
  </div>
)