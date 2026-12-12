// collections/Contracts.ts
import type { CollectionConfig } from 'payload'

export const Contracts: CollectionConfig = {
  slug: 'contracts',
  admin: { useAsTitle: 'contractNumber' },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data
        if (operation === 'create' && !data.contractNumber) {
          const result = await req.payload.find({
            collection: 'contracts',
            sort: '-contractNumber',
            limit: 1,
          })
          if (result.docs.length > 0) {
            const last = result.docs[0].contractNumber as string
            const num = parseInt(last.split('-').pop() || '0', 10) + 1
            data.contractNumber = `CON-1404-${String(num).padStart(3, '0')}`
          } else {
            data.contractNumber = 'CON-1404-001'
          }
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'contractNumber', type: 'text', unique: true, required: true, label: 'شماره قرارداد' },
    {
      name: 'contractType',
      type: 'select',
      required: true,
      options: [
        { label: 'قرارداد فروش', value: 'sale' },
        { label: 'قرارداد خرید', value: 'purchase' },
        { label: 'قرارداد ضمانت', value: 'guarantee' },
        { label: 'قرارداد امانی', value: 'consignment' },
      ],
      label: 'نوع قرارداد',
    },
    // اطلاعات طرفین
    { name: 'partyName', type: 'text', required: true, label: 'نام طرف حساب' },
    { name: 'partyNationalId', type: 'text', label: 'کد ملی / شناسه ملی' },
    { name: 'partyEconomicCode', type: 'text', label: 'کد اقتصادی' },
    { name: 'partyPhone', type: 'text', label: 'شماره تماس' },
    { name: 'partyAddress', type: 'textarea', label: 'آدرس' },
    // متن قرارداد
    { name: 'contractTerms', type: 'textarea', label: 'متن قرارداد / شرایط' },
    { name: 'customerObligations', type: 'textarea', label: 'تعهدات طرف حساب' },
    {
      name: 'warrantyPeriod',
      type: 'text',
      label: 'مدت ضمانت',
      admin: { condition: (data) => data?.contractType === 'guarantee' },
    },
    {
      name: 'guaranteeAmount',
      type: 'number',
      label: 'مبلغ ضمانت (ریال)',
      admin: { condition: (data) => data?.contractType === 'guarantee' },
    },
    // اتصال اختیاری به فاکتور (فقط برای قراردادهای غیرضمانتی)
    {
      name: 'relatedInvoice',
      type: 'relationship',
      relationTo: 'invoices',
      required: false,
      label: 'فاکتور مرتبط (اختیاری)',
      admin: { condition: (data) => data?.contractType !== 'guarantee' },
    },
  ],
}