
import type { CollectionConfig } from 'payload'

export const addressFields = ({
  defaultCollection,
}: {
  defaultCollection: CollectionConfig
}): CollectionConfig => ({
  ...defaultCollection,

  hooks: {
    ...defaultCollection.hooks,

    beforeChange: [
      ...(defaultCollection.hooks?.beforeChange ?? []),

      async ({ operation, req, data }) => {
        if (operation !== 'create') return data

        const user = req.user

        if (!user) {
          throw new Error('برای ثبت آدرس ابتدا وارد حساب کاربری شوید.')
        }

        // مدیر محدودیت تعداد آدرس ندارد
        if (user.role?.includes('admin')) {
          return data
        }

        const result = await req.payload.find({
          collection: 'addresses',
          where: {
            customer: {
              equals: user.id,
            },
          },
          limit: 3,
          depth: 0,
          overrideAccess: true,
          req,
        })

        if (result.totalDocs >= 2) {
          throw new Error(
            'حداکثر دو آدرس می‌توانید ثبت کنید. ابتدا یکی از آدرس‌های قبلی را حذف کنید.',
          )
        }

        return data
      },
    ],
  },
})
