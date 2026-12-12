
import type { Field } from 'payload'
import {adminOnlyFieldAccess } from '@/lib/auth-utils'
export const orderFields: Field[] = [
  {
    name: 'discountSnapshot',
    type: 'json',
    label: 'اطلاعات تخفیف سفارش',
    admin: {
      readOnly: true,
      description: 'اطلاعات تخفیف در زمان ثبت سفارش',
    },
  },

  {
    name: 'originalTotal',
    type: 'number',
    label: 'جمع قیمت قبل از تخفیف',
    admin: {
      readOnly: true,
    },
  },

  {
    name: 'discountTotal',
    type: 'number',
    label: 'مجموع تخفیف',
    admin: {
      readOnly: true,
    },
  },

  {
    name: 'discountFinalTotal',
    type: 'number',
    label: 'جمع نهایی بعد از تخفیف',
    admin: {
      readOnly: true,
    },
  },
  {
    name: 'inventoryRestored',
    type: 'checkbox',
    defaultValue: false,
    label: 'موجودی به انبار برگشته',
    admin: { readOnly: true, position: 'sidebar' },
  },
  {
    name: 'adminNote',
    label: 'یادداشت مدیر',
    type: 'textarea',
    access: {
      read: adminOnlyFieldAccess,
      update: adminOnlyFieldAccess,
      create: adminOnlyFieldAccess,
    },
  },
]
