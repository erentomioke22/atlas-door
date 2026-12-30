import type { ProductLite } from '@/lib/types'

function mediaUrl(media: any): string | undefined {
  if (!media) return undefined
  if (typeof media === 'string') return media
  if (typeof media === 'object' && media.url) return media.url
  return undefined
}

/**
 * داکیومنت محصول Payload (طرح فعلی: title / gallery / variants) را
 * به ProductLite تبدیل می‌کند. هم در صفحه‌ی /search و هم در /api/search
 * می‌توان از همین استفاده کرد.
 */
export function mapProduct(p: any): ProductLite {
  const images = (p.gallery || [])
    .map((row: any) => mediaUrl(row?.image))
    .filter(Boolean) as string[]

  return {
    id: String(p.id),
    title: p.title,
    slug: p.slug,
    desc: p.desc ?? '',
    content: p.content,

    // اولین تصویر گالری به‌عنوان تصویر اصلی
    mainImage: images[0] || '',

    category:
      p.category && typeof p.category === 'object'
        ? {
            id: String(p.category.id),
            title: p.category.title,
            slug: p.category.slug,
          }
        : (p.category ?? null),

    material: p.material,
    dimensions: p.dimensions,
    assemblyRequired: p.assemblyRequired,
    enableVariants: p.enableVariants,

    priceInIRR: p.priceInIRR ?? null,
    variants: p.variants ?? [],

    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  }
}
