import * as z from 'zod'

export const invoiceItemSchema = z.object({
  description: z.string().trim().min(1, 'شرح الزامی است'),
  notes: z.string().optional(),
  quantity: z.number().min(0.001, 'مقدار باید بیشتر از صفر باشد'),
  unit: z
    .enum(['متر مربع', 'متر طول', 'عدد', 'کیلوگرم', 'دستگاه', 'سرویس'])
    .optional(),
  unitPrice: z.number().min(0, 'قیمت نامعتبر'),
})

export const invoicePaymentSchema = z.object({
  type: z.enum(['payment', 'refund']),
  amount: z.number().min(0.01, 'مبلغ باید بیشتر از صفر باشد'),
  paymentDate: z.string().min(1, 'تاریخ تراکنش الزامی است'),
  method: z
    .enum(['cash', 'card_transfer', 'pos', 'bank_transfer', 'cheque', 'other'])
    .optional(),
  trackingNumber: z.string().optional(),
  description: z.string().optional(),
})

export const invoiceSchema = z.object({
  invoiceNumber: z.string().optional(),
  type: z.enum([
    'proforma',
    'sale',
    'purchase',
    'purchase_return',
    'sale_return',
    'scrap',
    'consignment',
  ]),

  // اطلاعات طرف حساب (رشته، تا صفر اول حذف نشود)
  customerName: z.string().trim().min(1, 'نام طرف حساب الزامی است'),
  companyName: z.string().optional(),
  customerPhone: z.string().trim().max(20, 'شماره تماس معتبر نیست').optional(),
  nationalId: z.string().trim().max(20).optional(),
  economicCode: z.string().trim().max(20).optional(),
  postalCode: z.string().trim().max(20).optional(),
  customerAddress: z.string().optional(),

  date: z.string().min(1, 'تاریخ صدور الزامی است'),
  dueDate: z.string().optional(),
  expiryDate: z.string().optional(),
  contract: z.string().optional(),

  items: z.array(invoiceItemSchema).min(1, 'حداقل یک قلم وارد کنید'),
  payments: z.array(invoicePaymentSchema).default([]),

  discountEnabled: z.boolean().default(false),
  discountAmount: z.number().min(0).default(0),
  taxEnabled: z.boolean().default(false),
  taxRate: z.number().min(0).max(100).default(0),
  shippingEnabled: z.boolean().default(false),
  shippingAmount: z.number().min(0).default(0),

  notes: z.string().optional(),

  showBankInfo: z.boolean().default(false),
  bankName: z.string().optional(),
  accountOwner: z.string().optional(),
  cardNumber: z.string().optional(),
  shebaNumber: z.string().optional(),
  accountNumber: z.string().optional(),
})

export type InvoiceFormInput = z.input<typeof invoiceSchema>
export type InvoiceFormData = z.output<typeof invoiceSchema>
