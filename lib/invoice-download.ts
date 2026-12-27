import { NextRequest, NextResponse } from 'next/server'
import { renderToBuffer } from '@react-pdf/renderer'
import React from 'react'
import '@/lib/pdf-fonts.server'
import { InvoicePDF, type InvoicePDFData } from '@/lib/InvoicePDF'

// react-pdf در سرور آدرس نسبی را باز نمی‌کند، پس تصویر امضا داخل داده قرار می‌گیرد
async function inlineImage(media: any, request: NextRequest) {
  if (!media || typeof media !== 'object' || !media.url) return null

  try {
    const url = new URL(media.url, request.nextUrl.origin)
    const sameOrigin = url.origin === request.nextUrl.origin
    const response = await fetch(url, {
      // کوکی کاربر فقط برای همین سایت فرستاده می‌شود
      headers: sameOrigin ? { cookie: request.headers.get('cookie') ?? '' } : {},
    })
    const type = response.headers.get('content-type')?.split(';')[0] ?? ''

    if (!response.ok || !['image/png', 'image/jpeg'].includes(type)) return null

    const base64 = Buffer.from(await response.arrayBuffer()).toString('base64')
    return { url: `data:${type};base64,${base64}` }
  } catch (error) {
    console.error('Signature image error:', error)
    return null
  }
}

export async function invoicePDFResponse(invoice: any, request: NextRequest) {
  const data: InvoicePDFData = {
    ...invoice,
    sellerSignature: await inlineImage(invoice.sellerSignature, request),
    customerSignature: await inlineImage(invoice.customerSignature, request),
  }

  const buffer = await renderToBuffer(
    React.createElement(InvoicePDF, { data }) as any,
  )

  const name = String(invoice.invoiceNumber || invoice.id).replace(
    /[^a-zA-Z0-9_-]/g,
    '-',
  )

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${name}.pdf"`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  })
}
