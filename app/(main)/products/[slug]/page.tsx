// app/(main)/products/[slug]/page.tsx

import { getPayload } from 'payload'
import config from '@payload-config'
import ProductPage from '@/components/pages/productPage'
import type { ProductFull } from '@/lib/types'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getServerSession } from '@/lib/get-session'
import { calculateDiscount } from '@/lib/ecommerce/pricing'
import { getSingleProduct } from '@/lib/payload/queries'

export const revalidate = 120

interface PageProps {
  params: Promise<{ slug: string }>
}

const getBaseUrl = () =>
  process.env.NEXT_PUBLIC_BASE_URL || 'https://www.atlasdoors.ir'



function getVariants(product: any): any[] {
  const variants = product.variants

  if (!variants) return []

  return Array.isArray(variants) ? variants : variants.docs ?? []
}

function getProductImage(product: any): string | null {
  const firstImage = product.gallery?.find(
    (item: any) => item?.image,
  )?.image

  if (typeof firstImage === 'string') return firstImage

  if (firstImage && typeof firstImage === 'object') {
    return firstImage.url ?? null
  }

  return null
}

function getProductPrice(product: any): number {
  const variants = getVariants(product)

  const prices = variants
    .map((variant) => {
      const price = Number(variant.priceInIRR)

      if (!Number.isFinite(price) || price <= 0) return null

      return calculateDiscount(price, variant).finalPrice
    })
    .filter((price): price is number => price !== null)

  if (prices.length) return Math.min(...prices)

  const productPrice = Number(product.priceInIRR)

  return Number.isFinite(productPrice) && productPrice > 0
    ? productPrice
    : 0
}


export async function generateStaticParams() {
  try {
    const payload = await getPayload({ config })

    const products = await payload.find({
      collection: 'products',
      limit: 1000,
      depth: 0,
      overrideAccess: true,
      where: {
        _status: {
          equals: 'published',
        },
      },
      select: {
        slug: true,
      },
    })

    return products.docs
      .filter((product) => product.slug)
      .map((product) => ({
        slug: product.slug as string,
      }))
  } catch (error) {
    console.error('Error generating product static params:', error)
    return []
  }
}


export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params

  try {
    const product = await getSingleProduct(slug)

    if (!product) {
      return {
        title: 'محصول یافت نشد | اطلس در',
        robots: {
          index: false,
          follow: false,
        },
      }
    }

    const baseUrl = getBaseUrl()
    const productUrl = `${baseUrl}/products/${slug}`

    const productMeta = (product as any).meta

    const title = productMeta?.title || product.title
    
    const description =
      productMeta?.description ||
      product.desc?.slice(0, 160) ||
      ''
    
    const image =
      typeof productMeta?.image === 'object'
        ? productMeta.image?.url
        : getProductImage(product)

    const price = getProductPrice(product)

    return {
      metadataBase: new URL(baseUrl),

      title: `${title} | اطلس در`,
      description,

      alternates: {
        canonical: productUrl,
      },

      openGraph: {
        title,
        description,
        url: productUrl,
        type: 'website',
        locale: 'fa_IR',
        siteName: 'Atlas Door',
        images: image
          ? [
              {
                url: image,
                width: 1200,
                height: 630,
                alt: title,
              },
            ]
          : [],
      },

      twitter: {
        card: image ? 'summary_large_image' : 'summary',
        title,
        description,
        images: image ? [image] : [],
      },

      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      },

      other: price > 0
        ? {
            'product:price:amount': String(price),
            'product:price:currency': 'IRR',
          }
        : {},
    }
  } catch (error) {
    console.error('Error generating product metadata:', error)

    return {
      title: 'خطا در دریافت محصول | اطلس در',
    }
  }
}


export default async function Page({ params }: PageProps) {
  const { slug } = await params

  const [product, session] = await Promise.all([
    getSingleProduct(slug),
    getServerSession(),
  ])

  if (!product) {
    notFound()
  }


  const baseUrl = getBaseUrl()
  const productUrl = `${baseUrl}/products/${slug}`

  const productImage = getProductImage(product)
  const productPrice = getProductPrice(product)
  const variants = getVariants(product)

  const hasStock = variants.length
    ? variants.some((variant) => Number(variant.inventory ?? 0) > 0)
    : Number(product.inventory ?? 0) > 0

  const productStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.desc || '',
    sku: String(product.id),
    image: product.gallery
      ?.map((item: any) => {
        const image = item?.image

        if (typeof image === 'string') return image

        return typeof image === 'object' ? image?.url : null
      })
      .filter(Boolean) ?? [],
    brand: {
      '@type': 'Brand',
      name: 'Atlas Door',
    },
    offers: productPrice > 0
      ? {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'IRR',
          price: productPrice,
          availability: hasStock
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          seller: {
            '@type': 'Organization',
            name: 'Atlas Door',
          },
        }
      : undefined,
  }

  const breadcrumbStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'صفحه اصلی',
        item: baseUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'محصولات',
        item: `${baseUrl}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title,
        item: productUrl,
      },
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productStructuredData),
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbStructuredData),
        }}
      />

      <ProductPage
        initialProduct={product as unknown as ProductFull}
        session={session}
      />
    </>
  )
}