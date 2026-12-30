import { APIError, type Access, type CollectionConfig, type Field } from 'payload'
import { isAdmin } from '../lib/auth-utils'
import { plainText } from '../lib/rich-text'
import { CONTRACT_TYPES, ContractType, contractTotals, defaultClauses, fillClause } from '../lib/contract-template'

const ownOrAdmin: Access = async ({ req }) => {
  if (!req.user) return false
  if ((await isAdmin({ req } as any)) === true) return true
  return { createdBy: { equals: req.user.id } }
}

const text = (name: string, label: string): Field => ({ name, type: 'text', label })
const area = (name: string, label: string): Field => ({ name, type: 'textarea', label })
const number = (name: string, label: string, defaultValue?: number): Field => ({ name, type: 'number', label, min: 0, defaultValue })
const date = (name: string, label: string): Field => ({ name, type: 'date', label })
const signature = (name: string, label: string): Field => ({ name, type: 'upload', relationTo: 'media', label })
const select = (name: string, label: string, options: Record<string, string>, defaultValue: string): Field => ({
  name, type: 'select', label, defaultValue, required: true,
  options: Object.entries(options).map(([value, label]) => ({ value, label })),
})

export const Contracts: CollectionConfig = {
  slug: 'contracts',
  labels: { singular: 'قرارداد', plural: 'قراردادها' },
  admin: {
    useAsTitle: 'contractNumber',
    group: 'امور مالی',
    defaultColumns: ['contractNumber', 'contractType', 'partyName', 'total', 'status', 'date'],
    listSearchableFields: ['contractNumber', 'partyName', 'partyPhone'],
    components: { views: { edit: { default: { Component: '/components/admin/ContractEditor#ContractEditor' } } } },
  },
  access: {
    create: ({ req }) => Boolean(req.user),
    read: ownOrAdmin,
    update: ownOrAdmin,
    delete: ownOrAdmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, operation, req }) => {
        const merged = { ...originalDoc, ...data }

        if (operation === 'create') {
          data.createdBy = req.user?.id
          if (!data.clauses?.length) data.clauses = defaultClauses(merged.contractType as ContractType)
        } else {
          delete data.createdBy
        }

        const { total, taxAmount, scheduled } = contractTotals(merged)
        data.total = total
        data.taxAmount = taxAmount

        // قرارداد نهایی نباید ناقص باشد
        if (merged.status === 'final') {
          const missing: string[] = []
          if (!merged.partyNationalId) missing.push('کد/شناسه ملی طرف قرارداد')
          if (!merged.partyAddress) missing.push('نشانی طرف قرارداد')
          if (!merged.subject) missing.push('موضوع قرارداد')
          if (merged.installments?.length && scheduled !== total) missing.push('برابر بودن جمع اقساط با مبلغ کل')
          if (merged.clauses?.some((c: any) => fillClause(plainText(c.body), merged).includes('..........'))) {
            missing.push('پر کردن جای‌خالی‌های بندها (مثل وجه التزام یا مدت)')
          }
          if (missing.length) throw new APIError(`برای نهایی کردن قرارداد لازم است: ${missing.join('، ')}`, 400)
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create' || doc.contractNumber) return doc
        return req.payload.update({
          collection: 'contracts',
          id: doc.id,
          data: { contractNumber: `AC-${String(doc.id).padStart(6, '0')}` },
          overrideAccess: true,
          req,
        })
      },
    ],
  },
  fields: [
    { name: 'contractNumber', type: 'text', label: 'شماره قرارداد', unique: true, admin: { readOnly: true } },
    select('contractType', 'نوع قرارداد', CONTRACT_TYPES, 'sale_service'),
    select('status', 'وضعیت', { draft: 'پیش‌نویس', final: 'نهایی', cancelled: 'لغو شده' }, 'draft'),
    select('ourSide', 'نقش ما', { supplier: 'فروشنده / مجری', customer: 'خریدار / کارفرما' }, 'supplier'),
    date('date', 'تاریخ قرارداد'),
    select('partyType', 'نوع طرف قرارداد', { person: 'حقیقی', company: 'حقوقی' }, 'person'),
    { name: 'partyName', type: 'text', label: 'نام طرف قرارداد', required: true },
    text('partyFatherName', 'نام پدر'),
    text('partyRepresentative', 'نماینده / مدیرعامل'),
    text('partyNationalId', 'کد/شناسه ملی'),
    text('partyEconomicCode', 'کد اقتصادی'),
    text('partyPostalCode', 'کد پستی'),
    text('partyPhone', 'تماس'),
    area('partyAddress', 'نشانی'),
    area('subject', 'موضوع'),
    area('projectAddress', 'محل اجرا'),
    {
      name: 'items', type: 'array', label: 'اقلام',
      fields: [text('description', 'شرح'), number('quantity', 'مقدار', 1), text('unit', 'واحد'), number('unitPrice', 'قیمت واحد')],
    },
    number('discountAmount', 'تخفیف', 0),
    number('shippingAmount', 'هزینه حمل', 0),
    number('taxRate', 'درصد مالیات', 10),
    number('taxAmount', 'مالیات'),
    number('total', 'مبلغ کل'),
    {
      name: 'installments', type: 'array', label: 'اقساط',
      fields: [
        text('title', 'عنوان'), number('amount', 'مبلغ'), date('dueDate', 'سررسید'),
        { name: 'method', type: 'select', label: 'روش', options: ['cash', 'card_transfer', 'pos', 'bank_transfer', 'cheque', 'other'] },
        text('sayadId', 'شناسه صیادی'),
        { name: 'paid', type: 'checkbox', label: 'تسویه شده', defaultValue: false },
      ],
    },
    number('deliveryDays', 'مدت اجرا (روز کاری)'),
    text('warrantyPeriod', 'مدت گارانتی'),
    number('delayPenalty', 'وجه التزام روزانه'),
    number('penaltyCap', 'سقف وجه التزام (درصد)', 10),
    text('guaranteeType', 'نوع تضمین'),
    number('guaranteeAmount', 'مبلغ تضمین'),
    text('arbitrator', 'داور'),
    area('customerObligations', 'تعهدات اضافه طرف قرارداد'),
    { name: 'clauses', type: 'array', label: 'بندها', fields: [text('title', 'عنوان'), area('body', 'متن')] },
    area('contractTerms', 'توضیحات و شرایط خاص'),
    text('witness1', 'شاهد اول'),
    text('witness2', 'شاهد دوم'),
    signature('sellerSignature', 'امضای ما'),
    signature('customerSignature', 'امضای طرف قرارداد'),
    { name: 'relatedInvoice', type: 'relationship', relationTo: 'invoices', label: 'فاکتور مرتبط' },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', label: 'ایجادکننده' },
  ],
}
