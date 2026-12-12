// collections/Invoices.ts
import type { CollectionConfig } from 'payload'

export const Invoices: CollectionConfig = {
  slug: 'invoices',
  admin: { useAsTitle: 'invoiceNumber' },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data
        if (Array.isArray(data.items)) {
          data.total = data.items.reduce(
            (sum: number, item: any) =>
              sum + (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0),
            0
          )
        }
        if (operation === 'create' && !data.invoiceNumber) {
          const result = await req.payload.find({
            collection: 'invoices',
            sort: '-invoiceNumber',
            limit: 1,
          })
          if (result.docs.length > 0) {
            const last = result.docs[0].invoiceNumber as string
            const num = parseInt(last.split('-').pop() || '0', 10) + 1
            data.invoiceNumber = `INV-1404-${String(num).padStart(3, '0')}`
          } else {
            data.invoiceNumber = 'INV-1404-001'
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'invoiceNumber', type: 'text', unique: true, required: true, label: 'شماره سند' },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'sale',
      options: [
        { label: 'پیش‌فاکتور', value: 'proforma' },
        { label: 'فاکتور فروش', value: 'sale' },
        { label: 'فاکتور خرید', value: 'purchase' },
        { label: 'برگشت خرید', value: 'purchase_return' },
        { label: 'برگشت فروش', value: 'sale_return' },
        { label: 'ضایعات', value: 'scrap' },
        { label: 'امانی', value: 'consignment' },
      ],
      label: 'نوع سند',
    },
    { name: 'customerName', type: 'text', required: true, label: 'نام طرف حساب' },
    { name: 'customerPhone', type: 'text', label: 'شماره تماس' },
    { name: 'date', type: 'date', label: 'تاریخ' },
    {
      name: 'contract',
      type: 'relationship',
      relationTo: 'contracts',
      required: false,
      label: 'قرارداد مرتبط (اختیاری)',
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      minRows: 1,
      label: 'اقلام',
      fields: [
        { name: 'description', type: 'text', required: true, label: 'شرح' },
        { name: 'notes', type: 'textarea', label: 'توضیحات (اختیاری)' },
        { name: 'quantity', type: 'number', required: true, min: 1, label: 'تعداد' },
        { name: 'unit', type: 'select', options: ['متر مربع', 'عدد', 'متر طول'], label: 'واحد' },
        { name: 'unitPrice', type: 'number', required: true, min: 0, label: 'قیمت واحد' },
      ],
    },
    {
      name: 'total',
      type: 'number',
      label: 'جمع کل',
      admin: { readOnly: true, description: 'به صورت خودکار از روی اقلام محاسبه می‌شود' },
    },
  ],
}