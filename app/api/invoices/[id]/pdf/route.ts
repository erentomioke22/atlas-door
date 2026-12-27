import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload'
import { getServerSession } from '@/lib/get-session'
import { invoicePDFResponse } from '@/lib/invoice-download'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'ابتدا وارد حساب کاربری شوید.' }, { status: 401 })
    }

    const { id } = await params
    const payload = await getPayload()

    const user = await payload.findByID({
      collection: 'users',
      id: session.user.id,
      depth: 0,
      overrideAccess: true,
    })

    // دسترسی را همان قانون read کالکشن بررسی می‌کند
    const invoice = await payload.findByID({
      collection: 'invoices',
      id,
      depth: 1,
      user,
      overrideAccess: false,
      disableErrors: true,
    })

    if (!invoice) {
      return NextResponse.json({ error: 'فاکتور پیدا نشد.' }, { status: 404 })
    }

    return await invoicePDFResponse(invoice, request)
  } catch (error) {
    console.error('Invoice PDF error:', error)
    return NextResponse.json({ error: 'ساخت فایل PDF با خطا مواجه شد.' }, { status: 500 })
  }
}
