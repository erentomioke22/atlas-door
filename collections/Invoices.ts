import { randomBytes } from 'node:crypto'
import { APIError, type CollectionConfig, type Access, type Field } from 'payload'
import { isAdmin, isAuthenticated } from '../lib/auth-utils'

const canAccessOwnInvoices: Access = async ({ req }) => {
  if (!req.user) return false
  if ((await isAdmin({ req } as any)) === true) return true
  return { createdBy: { equals: req.user.id } }
}

const canCreateInvoice: Access = async ({ req }) => {
  if (!req.user) return false
  return isAuthenticated({ req } as any)
}

const options = (...pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }))

const documentTypeOptions = options(
  ['proforma', 'پیش‌فاکتور'],
  ['sale', 'فاکتور فروش'],
  ['purchase', 'فاکتور خرید'],
  ['purchase_return', 'برگشت خرید'],
  ['sale_return', 'برگشت فروش'],
  ['scrap', 'ضایعات'],
  ['consignment', 'امانی'],
)
const documentStatusOptions = options(['issued', 'صادر شده'], ['cancelled', 'لغو شده'])
const paymentStatusOptions = options(
  ['unpaid', 'پرداخت نشده'],
  ['partial', 'پرداخت جزئی'],
  ['paid', 'پرداخت شده'],
  ['overdue', 'سررسید گذشته'],
  ['refunded', 'مسترد شده'],
)
const paymentMethodOptions = options(
  ['cash', 'نقدی'],
  ['card_transfer', 'کارت به کارت'],
  ['pos', 'کارت‌خوان'],
  ['bank_transfer', 'حواله بانکی'],
  ['cheque', 'چک'],
  ['other', 'سایر'],
)
const unitOptions = ['متر مربع', 'متر طول', 'عدد', 'کیلوگرم', 'دستگاه', 'سرویس'].map((value) => ({
  value,
  label: value,
}))
const paymentRecordTypeOptions = options(
  ['payment', 'پرداخت / دریافت وجه'],
  ['refund', 'برگشت وجه'],
)

/** فیلد عددی با جداکننده هزارگان و اعشار */
const numberField = (
  name: string,
  label: string,
  extra: Record<string, any> = {},
  suffix = 'ریال',
): Field => {
  const { admin, ...rest } = extra
  return {
    name,
    type: 'number',
    label,
    ...rest,
    admin: {
      ...admin,
      components: {
        Field: {
          path: '/components/admin/NumberInput#NumberInput',
          clientProps: { suffix },
        },
        Cell: '/components/admin/NumberCell#NumberCell',
      },
    },
  } as Field
}

const readOnly = { admin: { readOnly: true } }

const jalali = {
  Field: '/components/admin/JalaliDateField#JalaliDateField',
}

const section = (label: string, fields: Field[], initCollapsed = true): Field => ({
  type: 'collapsible',
  label,
  admin: { initCollapsed },
  fields,
})

const bankField = (name: string, label: string): Field => ({
  name,
  type: 'text',
  label,
  admin: { condition: (_, sibling) => sibling?.showBankInfo === true },
})

const signatureField = (name: string, label: string): Field => ({
  name,
  type: 'upload',
  relationTo: 'media',
  label,
  admin: { components: { Field: '/components/admin/SignatureField#SignatureField' } },
})

const relationId = (value: any) => (value && typeof value === 'object' ? value.id : value)

function calculateInvoice(data: any) {
  const items: any[] = Array.isArray(data.items) ? data.items : []
  const payments: any[] = Array.isArray(data.payments) ? data.payments : []
  const positive = (value: unknown) => Math.max(0, Number(value) || 0)

  const subtotal = Math.round(
    items.reduce((sum, i) => sum + positive(i.quantity) * positive(i.unitPrice), 0),
  )
  const discountAmount = data.discountEnabled
    ? Math.min(subtotal, positive(data.discountAmount))
    : 0
  const taxableAmount = subtotal - discountAmount
  const taxRate = Math.min(100, positive(data.taxRate))
  const taxAmount = data.taxEnabled ? Math.round((taxableAmount * taxRate) / 100) : 0
  const shippingAmount = data.shippingEnabled ? positive(data.shippingAmount) : 0
  const total = taxableAmount + taxAmount + shippingAmount

  for (const payment of payments) {
    const amount = Number(payment.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new APIError('مبلغ هر تراکنش باید بیشتر از صفر باشد.', 400)
    }
    if (!['payment', 'refund'].includes(payment.type)) {
      throw new APIError('نوع تراکنش معتبر نیست.', 400)
    }
  }

  const sumOf = (type: string) =>
    payments.filter((p) => p.type === type).reduce((sum, p) => sum + Number(p.amount), 0)

  const receivedAmount = sumOf('payment')
  const refundedAmount = sumOf('refund')

  if (refundedAmount > receivedAmount) {
    throw new APIError('مبلغ برگشتی نمی‌تواند از مجموع پرداخت‌ها بیشتر باشد.', 400)
  }

  const paidAmount = receivedAmount - refundedAmount
  const cancelled = data.documentStatus === 'cancelled'

  if (cancelled && paidAmount > 0) {
    throw new APIError('برای لغو فاکتور ابتدا باید تمام مبالغ پرداخت‌شده برگشت داده شوند.', 400)
  }

  const remainingAmount = cancelled ? 0 : Math.max(0, total - paidAmount)

  let paymentStatus = 'unpaid'
  if (receivedAmount > 0 && refundedAmount === receivedAmount) {
    paymentStatus = 'refunded'
  } else if (total > 0 && paidAmount >= total) {
    paymentStatus = 'paid'
  } else if (
    !cancelled &&
    data.dueDate &&
    new Date(data.dueDate).getTime() < Date.now() &&
    remainingAmount > 0
  ) {
    paymentStatus = 'overdue'
  } else if (paidAmount > 0) {
    paymentStatus = 'partial'
  }

  return {
    subtotal,
    discountAmount,
    taxAmount,
    shippingAmount,
    total,
    receivedAmount,
    refundedAmount,
    paidAmount,
    remainingAmount,
    paymentStatus,
  }
}

export const Invoices: CollectionConfig = {
  slug: 'invoices',
  labels: { singular: 'فاکتور', plural: 'فاکتورها' },

  admin: {
    useAsTitle: 'invoiceNumber',
    defaultColumns: [
      'invoiceNumber',
      'type',
      'customerName',
      'total',
      'documentStatus',
      'paymentStatus',
      'createdBy',
      'createdAt',
    ],
    listSearchableFields: ['invoiceNumber', 'customerName', 'customerPhone'],
    group: 'امور مالی',
    components: {
      views: {
        edit: {
          // فرم ساخت و ویرایش به شکل خود فاکتور
          default: { Component: '/components/admin/InvoiceEditor#InvoiceEditor' },
        },
      },
    },
  },

  access: {
    create: canCreateInvoice,
    read: canAccessOwnInvoices,
    update: canAccessOwnInvoices,
    delete: canAccessOwnInvoices,
  },

  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, operation, req }) => {
        if (!data) return data
        if (!req.user) {
          throw new APIError('برای ثبت یا ویرایش فاکتور باید وارد حساب کاربری شوید.', 401)
        }

        if (operation === 'create') {
          if (!data.type || !data.date) {
            throw new APIError('نوع سند و تاریخ الزامی است.', 400)
          }
          return {
            ...data,
            invoiceNumber: undefined,
            createdBy: req.user.id,
            documentStatus: 'issued',
          }
        }

        return {
          ...data,
          invoiceNumber: originalDoc?.invoiceNumber ?? data.invoiceNumber,
          type: originalDoc?.type,
          date: originalDoc?.date,
          createdBy: relationId(originalDoc?.createdBy),
        }
      },
    ],

    beforeChange: [
      async ({ data, operation, originalDoc }) => {
        if (!data) return data

        // توکن فقط در سرور ساخته می‌شود و از ورودی کاربر پذیرفته نمی‌شود
        const oldToken = operation === 'update' ? originalDoc?.publicAccessToken : undefined
        const enabled = data.enablePublicLink ?? originalDoc?.enablePublicLink ?? true
        data.publicAccessToken =
          oldToken || (enabled ? randomBytes(16).toString('base64url') : null)

        Object.assign(
          data,
          calculateInvoice({
            ...originalDoc,
            ...data,
            items: data.items ?? originalDoc?.items ?? [],
            payments: data.payments ?? originalDoc?.payments ?? [],
          }),
        )

        return data
      },
    ],

    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation !== 'create' || doc.invoiceNumber) return doc

        const sequence = Number(doc.id)
        if (!Number.isSafeInteger(sequence) || sequence < 1) {
          throw new APIError('شناسه فاکتور برای تولید شماره معتبر نیست.', 500)
        }

        return req.payload.update({
          collection: 'invoices',
          id: doc.id,
          data: { invoiceNumber: `AT-${String(sequence).padStart(6, '0')}` },
          overrideAccess: true,
          req,
        })
      },
    ],
  },

  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'اطلاعات فاکتور',
          fields: [
            section('اطلاعات اصلی سند', [
              {
                name: 'invoiceNumber',
                type: 'text',
                label: 'شماره فاکتور',
                unique: true,
                admin: { readOnly: true },
              },
              {
                name: 'type',
                type: 'select',
                required: true,
                defaultValue: 'sale',
                options: documentTypeOptions,
                label: 'نوع سند',
              },
              {
                name: 'documentStatus',
                type: 'select',
                required: true,
                defaultValue: 'issued',
                options: documentStatusOptions,
                label: 'وضعیت سند',
              },
              {
                name: 'paymentStatus',
                type: 'select',
                defaultValue: 'unpaid',
                options: paymentStatusOptions,
                label: 'وضعیت پرداخت',
                admin: {
                  readOnly: true,
                  description: 'براساس پرداخت‌ها و تاریخ سررسید محاسبه می‌شود.',
                },
              },
              {
                name: 'createdBy',
                type: 'relationship',
                relationTo: 'users',
                required: true,
                label: 'ایجادکننده',
                admin: { readOnly: true },
              },
            ]),

            section('تاریخ‌ها', [
              {
                name: 'date',
                type: 'date',
                required: true,
                defaultValue: () => new Date().toISOString(),
                label: 'تاریخ صدور',
                admin: { components: jalali },
              },
              {
                name: 'dueDate',
                type: 'date',
                label: 'تاریخ سررسید پرداخت',
                admin: { components: jalali },
              },
              {
                name: 'expiryDate',
                type: 'date',
                label: 'تاریخ انقضای پیش‌فاکتور',
                admin: {
                  condition: (_, sibling) => sibling?.type === 'proforma',
                  components: jalali,
                },
              },
            ]),

            section('اطلاعات طرف حساب', [
              { name: 'customerName', type: 'text', required: true, label: 'نام مشتری / طرف حساب' },
              { name: 'companyName', type: 'text', label: 'نام شرکت' },
              { name: 'customerPhone', type: 'text', label: 'شماره تماس' },
              { name: 'nationalId', type: 'text', label: 'کد ملی / شناسه ملی' },
              { name: 'economicCode', type: 'text', label: 'کد اقتصادی' },
              { name: 'postalCode', type: 'text', label: 'کد پستی' },
              { name: 'customerAddress', type: 'textarea', label: 'آدرس کامل مشتری' },
            ]),

            section('اقلام فاکتور', [
              {
                name: 'items',
                type: 'array',
                required: true,
                minRows: 1,
                label: 'اقلام',
                labels: { singular: 'قلم', plural: 'اقلام' },
                fields: [
                  { name: 'description', type: 'text', required: true, label: 'شرح کالا یا خدمات' },
                  { name: 'notes', type: 'textarea', label: 'توضیحات قلم' },
                  numberField(
                    'quantity',
                    'تعداد / مقدار',
                    { required: true, min: 0.001, defaultValue: 1 },
                    '',
                  ),
                  { name: 'unit', type: 'select', options: unitOptions, label: 'واحد اندازه‌گیری' },
                  numberField('unitPrice', 'قیمت واحد', {
                    required: true,
                    min: 0,
                    defaultValue: 0,
                  }),
                ],
              },
            ]),

            section('محاسبات مالی', [
              numberField('subtotal', 'جمع اقلام', readOnly),
              {
                name: 'discountEnabled',
                type: 'checkbox',
                defaultValue: false,
                label: 'اعمال تخفیف',
              },
              numberField('discountAmount', 'مبلغ تخفیف', {
                min: 0,
                defaultValue: 0,
                admin: { condition: (_: any, s: any) => s?.discountEnabled === true },
              }),
              { name: 'taxEnabled', type: 'checkbox', defaultValue: false, label: 'اعمال مالیات' },
              numberField(
                'taxRate',
                'درصد مالیات',
                {
                  min: 0,
                  max: 100,
                  defaultValue: 0,
                  admin: { condition: (_: any, s: any) => s?.taxEnabled === true },
                },
                '٪',
              ),
              numberField('taxAmount', 'مبلغ مالیات', readOnly),
              {
                name: 'shippingEnabled',
                type: 'checkbox',
                defaultValue: false,
                label: 'اعمال هزینه حمل',
              },
              numberField('shippingAmount', 'مبلغ حمل و نقل', {
                min: 0,
                defaultValue: 0,
                admin: { condition: (_: any, s: any) => s?.shippingEnabled === true },
              }),
              numberField('total', 'مبلغ نهایی فاکتور', readOnly),
            ]),

            section('دریافت‌ها و پرداخت‌ها', [
              {
                name: 'payments',
                type: 'array',
                label: 'تراکنش‌ها',
                labels: { singular: 'تراکنش', plural: 'تراکنش‌ها' },
                fields: [
                  {
                    name: 'type',
                    type: 'select',
                    required: true,
                    defaultValue: 'payment',
                    options: paymentRecordTypeOptions,
                    label: 'نوع تراکنش',
                  },
                  numberField('amount', 'مبلغ', { required: true, min: 0.01 }),
                  {
                    name: 'paymentDate',
                    type: 'date',
                    required: true,
                    defaultValue: () => new Date().toISOString(),
                    label: 'تاریخ تراکنش',
                  },
                  {
                    name: 'method',
                    type: 'select',
                    options: paymentMethodOptions,
                    label: 'روش پرداخت',
                  },
                  { name: 'trackingNumber', type: 'text', label: 'شماره پیگیری' },
                  { name: 'description', type: 'textarea', label: 'توضیحات' },
                ],
              },
              numberField('receivedAmount', 'مجموع پرداخت‌ها / دریافت‌ها', readOnly),
              numberField('refundedAmount', 'مجموع برگشت وجه', readOnly),
              numberField('paidAmount', 'خالص پرداخت‌شده', readOnly),
              numberField('remainingAmount', 'مانده فاکتور', readOnly),
            ]),

            section('شرایط و توضیحات', [
              { name: 'notes', type: 'textarea', label: 'توضیحات کلی فاکتور و شرایط پرداخت' },
            ]),

            section('اطلاعات حساب بانکی', [
              {
                name: 'showBankInfo',
                type: 'checkbox',
                defaultValue: false,
                label: 'نمایش اطلاعات بانکی در فاکتور',
              },
              bankField('bankName', 'نام بانک'),
              bankField('accountOwner', 'نام صاحب حساب'),
              bankField('cardNumber', 'شماره کارت'),
              bankField('shebaNumber', 'شماره شبا'),
              bankField('accountNumber', 'شماره حساب'),
            ]),

            section('مهر و امضا', [
              {
                name: 'showSignatures',
                type: 'checkbox',
                label: 'نمایش مهر و امضا در فاکتور',
                defaultValue: true,
              },
              signatureField('sellerSignature', 'مهر یا امضای فروشنده'),
              signatureField('customerSignature', 'مهر یا امضای مشتری'),
            ]),

            {
              name: 'contract',
              type: 'relationship',
              relationTo: 'contracts',
              label: 'قرارداد مرتبط',
            },

            section(
              'لینک دانلود و QR Code',
              [
                {
                  name: 'enablePublicLink',
                  type: 'checkbox',
                  defaultValue: true,
                  label: 'دانلود فاکتور با QR (هر کسی که لینک را داشته باشد)',
                },
                {
                  name: 'publicAccessToken',
                  type: 'text',
                  unique: true,
                  index: true,
                  label: 'توکن دسترسی عمومی',
                  admin: { readOnly: true },
                },
              ],
              false,
            ),
          ],
        },
      ],
    },
  ],
}
