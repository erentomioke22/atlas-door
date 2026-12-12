// lib/invoice-labels.ts
export const invoiceTypeLabels: Record<string, string> = {
  proforma: 'پیش‌فاکتور',
  sale: 'فاکتور فروش',
  purchase: 'فاکتور خرید',
  purchase_return: 'برگشت خرید',
  sale_return: 'برگشت فروش',
  scrap: 'ضایعات',
  consignment: 'امانی',
}

export const contractTypeLabels: Record<string, string> = {
  sale: 'قرارداد فروش',
  purchase: 'قرارداد خرید',
  guarantee: 'قرارداد ضمانت',
  consignment: 'قرارداد امانی',
}

export const getInvoiceTitle = (type?: string) =>
  invoiceTypeLabels[type || 'sale'] || 'فاکتور فروش'

export const getContractTitle = (type?: string) =>
  contractTypeLabels[type || 'sale'] || 'قرارداد'