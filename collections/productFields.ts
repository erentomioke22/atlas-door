
import type { Field } from 'payload'
import { slugField } from 'payload'
import { generateSlug } from '@/utilities/generateSlug'
import { editor } from '@/editor/editor'

export const productFields: Field[] = [
    {
        name: 'title',
        label: 'نام محصول',
        type: 'text',
        required: true,
      },
      slugField({
        useAsSlug: 'title',
        slugify: ({ valueToSlugify }) =>
          generateSlug(valueToSlugify),
      }),
      {
        name: 'desc',
        label: 'توضیحات کوتاه',
        type: 'textarea',
      },
      {
        name: 'category',
        label: 'دسته‌بندی',
        type: 'relationship',
        relationTo: 'categories',
        required: true,
      },
      {
        name: 'material',
        label: 'جنس محصول',
        type: 'select',
        options: [
          { label: 'آلومینیوم', value: 'aluminum' },
          { label: 'فولاد', value: 'steel' },
          { label: 'استیل', value: 'stainless steel' },
          { label: 'آهن', value: 'ferrum' },
          { label: 'کروم', value: 'chromium' },
          { label: 'چوب', value: 'wood' },
          { label: 'شیشه', value: 'glass' },
          { label: 'پلاستیک', value: 'plastic' },
        ],
      },

      {
        name: 'content',
        label: 'توضیحات کامل',
        type: 'richText',
        editor,
      },

      {
        name: 'gallery',
        label: 'گالری تصاویر محصول',
        type: 'array',
        fields: [
          {
            name: 'image',
            label: 'تصویر',
            type: 'upload',
            relationTo: 'media',
            required: true,
          },
          {
            name: 'caption',
            label: 'عنوان تصویر',
            type: 'text',
          },
          {
            name: 'variantOption',
            label: 'متعلق به رنگ',
            type: 'relationship',
            relationTo: 'variantOptions',
            admin: {
              condition: (data) => data?.enableVariants === true,
              description: 'تصویر متعلق به کدام رنگ است را انتخاب کنید. خالی بگذارید یعنی تصویر عمومی محصول.',
            },
          },
        ],
      },
      {
        name: 'unit',
        label: 'واحد اندازه‌گیری',
        type: 'select',
        defaultValue: 'sqm',
        options: [
          { label: 'متر مربع (㎡)', value: 'sqm' },
          { label: 'متر طول (m)', value: 'meter' },
          { label: 'عدد (Piece)', value: 'piece' },
          { label: 'شاخه (Branch)', value: 'branch' },
          { label: 'کیلوگرم (kg)', value: 'kg' },
        ],
        admin: {
          description: 'واحد اندازه‌گیری که قیمت بر اساس آن محاسبه می‌شود، مانند: متر مربع، ست، عدد',
        },
      },
      {
        name: 'dimensions',
        label: 'ابعاد محصول',
        type: 'text',
      },
      {
        name: 'assemblyRequired',
        label: 'نیاز به مونتاژ',
        type: 'checkbox',
        defaultValue: false,
      },
]
