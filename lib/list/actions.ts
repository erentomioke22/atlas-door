// lib/list/actions.ts
'use server'

import { getPayload } from 'payload'
import config from '@payload-config'
import type { PostLite, ProductLite } from '@/lib/types'
import type { Where } from 'payload'

export interface LoadMoreResult<T> {
  items: T[]
  hasMore: boolean
  totalCount: number
}

interface LoadMorePostsParams {
  filter: string
  page: number
  limit: number
}

export async function loadMorePosts({
  filter,
  page,
  limit,
}: LoadMorePostsParams): Promise<LoadMoreResult<PostLite>> {
  try {
    if (!Number.isInteger(page) || !Number.isInteger(limit) || page < 1 || limit < 1) {
      return { items: [], hasMore: false, totalCount: 0 }
    }

    const payload = await getPayload({ config })

    let where: Where | undefined

    if (filter) {
      const tagResult = await payload.find({
        collection: 'tags',
        where: { slug: { equals: filter } },
        limit: 1,
        depth: 0,
      })
      const tag = tagResult.docs[0]
      if (!tag) {
        return { items: [], hasMore: false, totalCount: 0 }
      }
      where = { tags: { in: [String(tag.id)] } }
    }

    const result = await payload.find({
      collection: 'posts',
      where,
      sort: '-publishedAt',
      page,
      limit,
      depth: 1,
    })

    return {
      items: result.docs as unknown as PostLite[],
      hasMore: result.hasNextPage,
      totalCount: result.totalDocs,
    }
  } catch (error) {
    console.error('loadMorePosts error:', error)
    throw new Error('خطا در بارگذاری بیشتر مقالات')
  }
}





interface LoadMoreProductsParams {
  filter: string
  page: number
  limit: number
}

export async function loadMoreProducts({
  filter,
  page,
  limit,
}: LoadMoreProductsParams): Promise<LoadMoreResult<ProductLite>> {
  try {
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1
    ) {
      return {
        items: [],
        hasMore: false,
        totalCount: 0,
      }
    }

    const payload = await getPayload({ config })

    let where: Where | undefined

    // فیلتر دسته‌بندی
    if (filter) {
      const categoryResult = await payload.find({
        collection: 'categories',

        where: {
          slug: {
            equals: filter,
          },
        },

        limit: 1,
        depth: 0,
      })

      const category = categoryResult.docs[0]

      if (!category) {
        return {
          items: [],
          hasMore: false,
          totalCount: 0,
        }
      }

      where = {
        category: {
          equals: category.id,
        },
      }
    }

    // دریافت محصولات
    const result = await payload.find({
      collection: 'products',

      where,

      sort: '-createdAt',

      page,

      limit,

      depth: 3,
    })

    return {
      items: result.docs as unknown as ProductLite[],
      hasMore: result.hasNextPage,
      totalCount: result.totalDocs,
    }

  } catch (error) {
    console.error('loadMoreProducts error:', error)

    throw new Error('خطا در بارگذاری بیشتر محصولات')
  }
}
