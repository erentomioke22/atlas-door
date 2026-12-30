import React from 'react'
import Link from 'next/link'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    absolute: 'صفحه ای یافت نشد - 404',
  },
}

const NotFound = () => {
  return (
    <main className="flex flex-col min-h-screen place-items-center justify-center my-auto px-6  -mt-20">
      <div className="text-center">
        <p className="text-base font-semibold ">404</p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight  sm:text-5xl">صفحه ای یافت نشد</h1>
        <p className="mt-6 text-base leading-7 text-neutral-500 dark:text-neutral-300">
          متاسفانه صفحه ای که شما دنبالش هستید یافت نشد
        </p>
        <div className="mt-10 flex items-center justify-center gap-x-6">
          <Link
            href="/"
            className="rounded-full px-3.5 py-2.5 text-sm bg-black dark:bg-white text-white dark:text-black"
          >
            برگشت به خانه
          </Link>
        </div>
      </div>
    </main>
  )
}

export default NotFound
