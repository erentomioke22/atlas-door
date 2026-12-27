import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload'
import { invoicePDFResponse } from '@/lib/invoice-download'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/** مقصد QR پایین فاکتور؛ بدون ورود، فقط با توکن */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const notFound = () =>
    NextResponse.json({ error: 'فاکتور پیدا نشد.' }, { status: 404 })

  try {
    const { token } = await params
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return notFound()

    const payload = await getPayload()
    const { docs } = await payload.find({
      collection: 'invoices',
      where: {
        and: [
          { publicAccessToken: { equals: token } },
          { enablePublicLink: { equals: true } },
        ],
      },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })

    if (!docs[0]) return notFound()

    return await invoicePDFResponse(docs[0], request)
  } catch (error) {
    console.error('Public invoice error:', error)
    return NextResponse.json({ error: 'ساخت فایل PDF با خطا مواجه شد.' }, { status: 500 })
  }
}
