
'use client'

import InfiniteList from '@/components/list/infiniteList'
import ProductCard from '@/components/products/productCard'

import { loadMoreProducts } from '@/lib/list/actions'

import type {
  ProductLite,
  CategoryLite,
} from '@/lib/types'

interface Props {
  initialProducts: ProductLite[]
  initialCategories: CategoryLite[]
  selectedCategory: string
  totalCount: number
  initialLimit: number
  loadMoreLimit: number
}

export default function ProductsListClient({
  initialProducts,
  initialCategories,
  selectedCategory,
  totalCount,
  initialLimit,
  loadMoreLimit,
}: Props) {
  return (
    <InfiniteList<ProductLite>

      initialItems={initialProducts}

      initialFilters={initialCategories.map((category) => ({
        id: category.id,
        name: category.title,
        slug: category.slug,
        count: category.count,
      }))}

      initialTotalCount={totalCount}

      selectedFilter={selectedCategory}

      initialLimit={initialLimit}

      loadMoreLimit={loadMoreLimit}

      listType="products"

      filterKey="category"

      emptyIcon="🛍️"

      emptyTitle="هیچ محصولی پیدا نشد"

      emptyMessage="با دسته‌بندی دیگری جستجو کنید"

      emptyActionLabel="مشاهده همه محصولات"

      itemPrefix=""

      showAllLabel="همه"

      moreLabel={(count) => `+${count} دسته دیگر`}

      countLabel={(count) => `${count} محصول یافت شد`}

      renderItem={(product) => (
        <ProductCard
          key={product.id}
          product={product}
        />
      )}

      onLoadMore={loadMoreProducts}

    />
  )
}
