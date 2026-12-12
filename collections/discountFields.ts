import type { Field } from 'payload'
import { calculateDiscount } from '@/lib/ecommerce/pricing'
import { adminOnlyFieldAccess } from '@/lib/auth-utils'

type DiscountSiblingData = {
  discountEnabled?: boolean
  discountValue?: number | null
  discountStartDate?: string | null
  discountEndDate?: string | null
  priceInIRR?: number | null
}

function getDiscountData(
  data: unknown,
): DiscountSiblingData {
  return (data ?? {}) as DiscountSiblingData
}

function validateDiscountDates(
  data: DiscountSiblingData,
): true | string {
  if (!data.discountEnabled) return true

  if (!data.discountStartDate) {
    return 'تاریخ شروع تخفیف الزامی است.'
  }

  if (!data.discountEndDate) {
    return 'تاریخ پایان تخفیف الزامی است.'
  }

  const start = new Date(data.discountStartDate).getTime()
  const end = new Date(data.discountEndDate).getTime()

  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 'تاریخ تخفیف معتبر نیست.'
  }

  if (start >= end) {
    return 'تاریخ شروع باید قبل از تاریخ پایان باشد.'
  }

  return true
}

type DiscountValidationContext = {
  siblingData?: unknown
}

function validateDiscountValue(
  value: unknown,
  options: DiscountValidationContext,
): true | string {
  const siblingData = getDiscountData(options.siblingData)

  if (!siblingData.discountEnabled) return true

  const amount = Number(value)

  if (!Number.isFinite(amount) || amount < 1 || amount > 100) {
    return 'درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.'
  }

  return true
}

function validateDiscountStartDate(
  value: unknown,
  options: DiscountValidationContext,
): true | string {
  const siblingData = getDiscountData(options.siblingData)

  if (!siblingData.discountEnabled) return true

  if (!value) {
    return 'تاریخ شروع تخفیف الزامی است.'
  }

  return validateDiscountDates({
    ...siblingData,
    discountStartDate: String(value),
  })
}

function validateDiscountEndDate(
  value: unknown,
  options: DiscountValidationContext,
): true | string {
  const siblingData = getDiscountData(options.siblingData)

  if (!siblingData.discountEnabled) return true

  if (!value) {
    return 'تاریخ پایان تخفیف الزامی است.'
  }

  return validateDiscountDates({
    ...siblingData,
    discountEndDate: String(value),
  })
}


export const discountFields: Field[] = [
  {
    name: 'discountEnabled',
    type: 'checkbox',
    label: 'فعال بودن تخفیف',
    defaultValue: false,

    access: {
      read: () => true,
      create: adminOnlyFieldAccess,
      update: adminOnlyFieldAccess,
    },

    admin: {
      position: 'sidebar',
      description: 'برای فعال کردن تخفیف این گزینه را روشن کنید.',
    },
  },

  {
    name: 'discountValue',
    type: 'number',
    label: 'درصد تخفیف',
    min: 1,
    max: 100,

    access: {
      read: () => true,
      create: adminOnlyFieldAccess,
      update: adminOnlyFieldAccess,
    },

    validate: validateDiscountValue,

    admin: {
      position: 'sidebar',
      condition: (_, siblingData) =>
        siblingData?.discountEnabled === true,
      description: 'درصد تخفیف محصول را از ۱ تا ۱۰۰ وارد کنید.',
    },
  },

  {
    name: 'discountStartDate',
    type: 'date',
    label: 'تاریخ و ساعت شروع تخفیف',

    access: {
      read: () => true,
      create: adminOnlyFieldAccess,
      update: adminOnlyFieldAccess,
    },

    admin: {
      position: 'sidebar',
      condition: (_, siblingData) =>
        siblingData?.discountEnabled === true,
      date: {
        pickerAppearance: 'dayAndTime',
        displayFormat: 'yyyy/MM/dd HH:mm',
      },
    },

    validate: validateDiscountStartDate
  },

  {
    name: 'discountEndDate',
    type: 'date',
    label: 'تاریخ و ساعت پایان تخفیف',

    access: {
      read: () => true,
      create: adminOnlyFieldAccess,
      update: adminOnlyFieldAccess,
    },

    admin: {
      position: 'sidebar',
      condition: (_, siblingData) =>
        siblingData?.discountEnabled === true,
      date: {
        pickerAppearance: 'dayAndTime',
        displayFormat: 'yyyy/MM/dd HH:mm',
      },
    },

    validate: validateDiscountEndDate
  },

  {
    name: 'discountIsActive',
    type: 'checkbox',
    virtual: true,

    access: {
      read: () => true,
    },

    admin: {
      hidden: true,
    },

    hooks: {
      afterRead: [
        ({ siblingData }) => {
          const data = getDiscountData(siblingData)
          const price = Number(data.priceInIRR)

          return calculateDiscount(
            price,
            data,
          ).isDiscountActive
        },
      ],
    },
  },

  {
    name: 'discountAmount',
    type: 'number',
    virtual: true,

    access: {
      read: () => true,
    },

    admin: {
      hidden: true,
    },

    hooks: {
      afterRead: [
        ({ siblingData }) => {
          const data = getDiscountData(siblingData)
          const price = Number(data.priceInIRR)

          return calculateDiscount(
            price,
            data,
          ).discountAmount
        },
      ],
    },
  },

  {
    name: 'discountPercent',
    type: 'number',
    virtual: true,

    access: {
      read: () => true,
    },

    admin: {
      hidden: true,
    },

    hooks: {
      afterRead: [
        ({ siblingData }) => {
          const data = getDiscountData(siblingData)
          const price = Number(data.priceInIRR)

          return calculateDiscount(
            price,
            data,
          ).discountPercent
        },
      ],
    },
  },

  {
    name: 'discountedPrice',
    type: 'number',
    virtual: true,

    access: {
      read: () => true,
    },

    admin: {
      hidden: true,
    },

    hooks: {
      afterRead: [
        ({ siblingData }) => {
          const data = getDiscountData(siblingData)
          const price = Number(data.priceInIRR)

          return calculateDiscount(
            price,
            data,
          ).finalPrice
        },
      ],
    },
  },
]
