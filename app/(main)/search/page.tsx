// app/(main)/search/page.tsx
import { Metadata } from 'next';
import SearchResultsPage from '@/components/searchResultsPage';
import { getPayload } from 'payload';
import configPromise from '@payload-config';
import type { PostLite, ProductLite } from '@/lib/types';
import { mapProduct } from '@/lib/productMapper';

export const metadata: Metadata = {
  title: 'جستجو | اطلس در',
  robots: { index: false, follow: false },
};

function mediaUrl(media: any): string | undefined {
  if (!media) return undefined;
  if (typeof media === 'string') return media;
  if (typeof media === 'object' && media.url) return media.url;
  return undefined;
}

interface PageProps {
  searchParams: Promise<{ q?: string; type?: string }>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const { q = '' } = await searchParams;

  if (q.length < 2) {
    return (
      <div className="container max-w-4xl mx-auto px-5 py-20 text-center space-y-4">
        <div className="text-6xl">🔍</div>
        <h1 className="text-2xl font-bold">جستجو</h1>
        <p className="text-neutral-500">برای جستجو حداقل ۲ حرف وارد کنید</p>
      </div>
    );
  }

  const payload = await getPayload({ config: configPromise });

  const [postsRes, productsRes] = await Promise.all([
    payload.find({
      collection: 'posts',
      where: { title: { like: q } },
      limit: 20,
      depth: 2,
    }),
    payload.find({
      collection: 'products',
      where: { title: { like: q } },
      limit: 20,
      depth: 2,
    }),
  ]);

  const posts: PostLite[] = postsRes.docs.map((p: any) => ({
    id: String(p.id),
    title: p.title,
    slug: p.slug,
    desc: p.desc,
    mainImage: mediaUrl(p.mainImage),
    publishedAt: p.publishedAt,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    discussions: p.discussions,
    author: p.author
      ? {
          id: String(p.author.id),
          name: p.author.name ?? p.author.displayName ?? 'ناشناس',
          displayName: p.author.displayName ?? p.author.name ?? 'ناشناس',
          image: mediaUrl(p.author.image),
        }
      : undefined,
    tags: (p.tags || []).map((t: any) => ({
      id: String(t.id),
      name: t.name,
      slug: t.slug,
    })),
  }));

  const products: ProductLite[] = productsRes.docs.map(mapProduct);

  return (
    <SearchResultsPage
      query={q}
      posts={posts}
      products={products}
    />
  );
}