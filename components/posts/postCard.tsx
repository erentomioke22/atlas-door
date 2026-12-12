'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { IoShareOutline } from 'react-icons/io5';
import { toast } from 'sonner';
import moment from 'moment-jalaali';
import { PostLite } from '@/lib/types';
import ImageCom from '../ui/Image';

moment.loadPersian({ usePersianDigits: true });

interface PostCardProps {
  post: PostLite;
}

function getImageUrl(image: any): string | null {
  if (!image) return null;
  if (typeof image === 'string') return image;
  if (typeof image === 'object' && image.url) return image.url;
  return null;
}



export default function PostCard({ post }: PostCardProps) {
  const handleShare = async () => {
    const link = `/posts/${post.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: post.desc || '',
          url: link,
        });
      } else {
        await navigator.clipboard.writeText(link);
        toast.success('لینک کپی شد');
      }
    } catch {
      // کاربر لغو کرد
    }
  };

  const formattedDate = post.createdAt
    ? moment(post.createdAt).locale('fa').fromNow()
    : 'تاریخ نامعتبر';

  const authorImage = getImageUrl(post.author?.image);
  const mainImage = getImageUrl(post.mainImage);

  

  return (
    <article className="bg-lcard dark:bg-dcard dark:hover:ring-dbtn sm:w-64 hover:ring-2 hover:ring-lbtn duration-500 max-sm:w-full rounded-3xl py-2 space-y-1 px-3 select-none">
      <div className="flex justify-between">
        <div className="flex gap-1 sm:gap-2 p-1 text-[10px]">
          {authorImage ? (
            <Image
              src={authorImage}
              alt={post.author?.displayName || ''}
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg"
            />
          ) : (
            <div className="h-9 w-9 rounded-lg bg-linear-to-tr from-redorange to-yellow" />
          )}
          <div className="flex flex-col truncate">
            <div>
            <p className="truncate capitalize">{post.author?.displayName || 'ناشناس'}</p>
            </div>
            <p className="text-neutral-500 dark:text-neutral-400 truncate">
              {formattedDate}
            </p>
          </div>
        </div>
        <button
          aria-label="اشتراک‌گذاری"
          className="text-sm my-auto"
          onClick={handleShare}
        >
          <IoShareOutline className="text-[16px]" />
        </button>
      </div>

      <Link
        href={`/posts/${post.slug}`}
        className="flex flex-col justify-between h-full"
      >
        <div>
          {mainImage && (
            <div className="relative  overflow-hidden">
              <ImageCom
                src={mainImage}
                alt={post.imageAlt || post.title}
                className="object-cover w-full h-36 md:h-40 rounded-3xl"
              />
            </div>
          )}
          <div className="space-y-1 text-wrap">
            <h2 className="text-wrap line-clamp-3 hover:underline duration-150 decoration-2">
              {post.title}
            </h2>
            <p className="text-neutral-500 dark:text-neutral-400 text-[10px] line-clamp-2">
              {post.desc || ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 justify-end text-[12px] mt-2">
          {post.tags?.slice(0, 3).map((tag) => (
            <span key={tag.id} className="text-neutral-500 dark:text-neutral-400">
              <span className="text-black dark:text-white">#</span>
              {tag.name}
            </span>
          ))}
          {post.tags && post.tags.length > 3 && (
            <span className="text-neutral-500 dark:text-neutral-400">...</span>
          )}
        </div>
      </Link>
    </article>
  );
}