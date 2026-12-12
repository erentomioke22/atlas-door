import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { renderToStream } from '@react-pdf/renderer'
import { InvoicePDF } from '@/lib/InvoicePDF'
import React from 'react'
import type { DocumentProps } from '@react-pdf/renderer'

export const runtime = 'nodejs' // مهم: react-pdf در لبه اجرا نمی‌شود

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const payload = await getPayload({ config })

  const invoice = await payload.findByID({
    collection: 'invoices',
    id,
  })

  if (!invoice) {
    return new NextResponse('فاکتور پیدا نشد', { status: 404 })
  }

  const element = React.createElement(InvoicePDF, { data: invoice as any }) as React.ReactElement<DocumentProps>
  const stream = await renderToStream(element)

  return new NextResponse(stream as unknown as ReadableStream, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${invoice.invoiceNumber}.pdf"`,
    },
  })
}




export async function POST(req: NextRequest) {
  const payload = await getPayload({ config })
  const body = await req.json()
  const doc = await payload.create({ collection: 'invoices', data: body })
  return NextResponse.json({ doc })
}