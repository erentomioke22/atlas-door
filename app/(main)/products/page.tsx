
import type { Metadata } from 'next'
import { Suspense } from 'react'

import { getProductsListData } from '@/lib/payload/queries'

import ProductsListClient from '@/components/pages/productListPage'

import PostsSkeleton from '@/components/ui/loading/postsSkeleton'

const BASE_URL = (
  process.env.NEXT_PUBLIC_BASE_URL || 'https://www.atlasdoor.ir'
).replace(/\/$/, '')

const INITIAL_PRODUCTS_LIMIT = 9
const LOAD_MORE_LIMIT = 9

interface PageProps {
  searchParams: Promise<{
    category?: string
  }>
}

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  title: {
    absolute: 'خرید انواع شیشه سکوریت، درب اتوماتیک و تجهیزات | اطلس در',
  },

  description:
    'مشاهده و خرید انواع شیشه سکوریت، درب اتوماتیک، کرکره برقی، پارتیشن شیشه‌ای، جام بالکن و تجهیزات مرتبط از اطلس در.',

  keywords: [
    'خرید شیشه سکوریت',
    'قیمت شیشه سکوریت',
    'خرید درب اتوماتیک',
    'تجهیزات درب اتوماتیک',
    'کرکره برقی',
    'پارتیشن شیشه ای',
    'جام بالکن',
    'نرده شیشه ای',
  ],

  alternates: {
    canonical: `${BASE_URL}/products`,
  },

  openGraph: {
    title: 'محصولات اطلس در | شیشه سکوریت و درب اتوماتیک',
    description:
      'مشاهده محصولات و تجهیزات تخصصی شیشه سکوریت، درب اتوماتیک و کرکره برقی.',
    url: `${BASE_URL}/products`,
    siteName: 'Atlas Door',
    locale: 'fa_IR',
    type: 'website',
    images: [
      {
        url: `${BASE_URL}/images/og-products.jpg`,
        width: 1200,
        height: 630,
        alt: 'محصولات اطلس در',
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: 'محصولات اطلس در',
    description:
      'مشاهده و خرید انواع محصولات شیشه سکوریت و درب اتوماتیک.',
    images: [`${BASE_URL}/images/og-products.jpg`],
  },

  robots: {
    index: true,
    follow: true,
  },
}

function ProductsJsonLd() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'محصولات اطلس در',
    description:
      'مجموعه محصولات تخصصی شیشه سکوریت، درب اتوماتیک و کرکره برقی.',
    url: `${BASE_URL}/products`,
    publisher: {
      '@type': 'Organization',
      name: 'اطلس در',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd),
      }}
    />
  )
}

export default async function ProductsPage({
  searchParams,
}: PageProps) {
  const params = await searchParams

  const selectedCategory = params.category || ''

  const {
    products: initialProducts,
    totalCount,
    categories: allCategories,
  } = await getProductsListData(selectedCategory)

  return (
    <>
      <ProductsJsonLd />

      <main className="container max-w-7xl px-5 py-20 mx-auto space-y-10">

        {/* عنوان صفحه */}

        <div className="space-y-4">

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight">

            {selectedCategory ? (
              <>
                محصولات{' '}

                <span className="text-neutral-500 dark:text-neutral-400">
                  {allCategories.find(
                    (category) => category.slug === selectedCategory,
                  )?.title || selectedCategory}
                </span>
              </>
            ) : (
              'همه محصولات'
            )}

          </h1>

          {selectedCategory && (
            <p className="text-neutral-500 dark:text-neutral-400">
              {totalCount} محصول در این دسته‌بندی
            </p>
          )}

        </div>

        {/* لیست محصولات */}

        <Suspense
          key={selectedCategory}
          fallback={
            <PostsSkeleton count={INITIAL_PRODUCTS_LIMIT} />
          }
        >
          <ProductsListClient
            initialProducts={initialProducts}
            initialCategories={allCategories}
            selectedCategory={selectedCategory}
            totalCount={totalCount}
            initialLimit={INITIAL_PRODUCTS_LIMIT}
            loadMoreLimit={LOAD_MORE_LIMIT}
          />
        </Suspense>

      </main>
    </>
  )
}
