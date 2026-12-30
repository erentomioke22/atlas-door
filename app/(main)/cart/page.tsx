import { Metadata } from 'next'
import { getServerSession } from '@/lib/get-session'
import CartPageClient from '@/components/pages/cartPage'

export const metadata: Metadata = {
  metadataBase: new URL(`${process.env.NEXT_PUBLIC_BASE_URL}`),
  title: {
    default: 'سبد خرید | اطلس در',
    template: '%s | سبد خرید - اطلس در',
  },
  description:
    'نمایندگی شیشه سکوریت و فروش محصولات کرکره برقی و درب اتوماتیک ونصب انواع پارتیشن و جام بالکن ها',
  keywords:
    'کرکره برقی,درب اتوماتیک,جام باکن,پارتیشن شیشه ای,پارتیشن حمامی,پارتیشن حمومی, پارتیشن,موتور درب اتوماتیک,موتور کرکره برقی,سکوریت شیشه',
  twitter: {
    card: 'summary_large_image',
  },
  openGraph: {
    title: 'سبد خريد',
    description:
      'نمایندگی شیشه سکوریت و فروش محصولات کرکره برقی و درب اتوماتیک ونصب انواع پارتیشن و جام بالکن ها',
    type: 'website',
    locale: 'fa_IR',
    url: `${process.env.NEXT_PUBLIC_BASE_URL}`,
    siteName: 'Atas door',
  },
}

export default async function Page() {
  const session = await getServerSession()

  return (
    <div>
      <CartPageClient session={session} />
    </div>
  )
}
