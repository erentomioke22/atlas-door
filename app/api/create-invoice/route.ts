// import { NextRequest, NextResponse } from 'next/server'
// import { getPayload } from '@/lib/payload'
// import { getServerSession } from '@/lib/get-session'
// import { createLocalReq } from 'payload'
// import { invoiceSchema } from '@/lib/validation'

// export const runtime = 'nodejs'

// export async function POST(request: NextRequest) {
//   try {
//     const session = await getServerSession()

//     if (!session?.user?.id) {
//       return NextResponse.json(
//         { error: 'برای ثبت فاکتور ابتدا وارد حساب کاربری شوید.' },
//         { status: 401 },
//       )
//     }

//     const payload = await getPayload()

//     const user = await payload.findByID({
//       collection: 'users',
//       id: session.user.id,
//       depth: 0,
//       overrideAccess: true,
//     })

//     if (!user) {
//       return NextResponse.json(
//         { error: 'کاربر معتبر نیست.' },
//         { status: 401 },
//       )
//     }

//     const rawBody: unknown = await request.json()
//     const parsed = invoiceSchema.safeParse(rawBody)

//     if (!parsed.success) {
//       return NextResponse.json(
//         {
//           error: parsed.error.issues[0]?.message || 'اطلاعات فاکتور معتبر نیست.',
//           issues: parsed.error.issues,
//         },
//         { status: 400 },
//       )
//     }

//     const body = parsed.data

//     const items = body.items.map((item) => ({
//       description: item.description.trim(),
//       notes: item.notes || '',
//       quantity: item.quantity,
//       unit: item.unit || undefined,
//       unitPrice: item.unitPrice,
//     }))

//     const payments = body.payments.map((payment) => ({
//       type: payment.type,
//       amount: payment.amount,
//       paymentDate: payment.paymentDate,
//       method: payment.method || undefined,
//       trackingNumber: payment.trackingNumber || '',
//       description: payment.description || '',
//     }))

//     const data = {
//       type: body.type,
//       date: body.date,
//       customerName: body.customerName.trim(),
//       companyName: body.companyName || '',
//       customerPhone: body.customerPhone || '',
//       nationalId: body.nationalId || '',
//       economicCode: body.economicCode || '',
//       province: body.province || '',
//       city: body.city || '',
//       postalCode: body.postalCode || '',
//       customerAddress: body.customerAddress || '',

//       dueDate: body.dueDate || undefined,
//       expiryDate: body.type === 'proforma'
//         ? body.expiryDate || undefined
//         : undefined,

//       contract: body.contract || undefined,

//       currency: 'toman' as const,
//       documentStatus: 'issued' as const,

//       items,
//       payments,

//       discountEnabled: body.discountEnabled,
//       discountAmount: body.discountAmount,

//       taxEnabled: body.taxEnabled,
//       taxRate: body.taxRate,

//       shippingEnabled: body.shippingEnabled,
//       shippingAmount: body.shippingAmount,

//       paymentTerms: body.paymentTerms || '',
//       notes: body.notes || '',

//       showBankInfo: body.showBankInfo,
//       bankName: body.bankName || '',
//       accountOwner: body.accountOwner || '',
//       cardNumber: body.cardNumber || '',
//       shebaNumber: body.shebaNumber || '',
//       accountNumber: body.accountNumber || '',
//     }

//     const req = await createLocalReq(
//       {
//         user,
//         req: {
//           headers: request.headers,
//         },
//       },
//       payload,
//     )

//     const doc = await payload.create({
//       collection: 'invoices',
//       data,
//       req,
//       user,
//       overrideAccess: false,
//     })

//     return NextResponse.json(
//       {
//         success: true,
//         doc: {
//           id: doc.id,
//           invoiceNumber: doc.invoiceNumber,
//           total: doc.total,
//           receivedAmount: doc.receivedAmount,
//           refundedAmount: doc.refundedAmount,
//           paidAmount: doc.paidAmount,
//           remainingAmount: doc.remainingAmount,
//           paymentStatus: doc.paymentStatus,
//         },
//       },
//       { status: 201 },
//     )
//   } catch (error) {
//     console.error('Create invoice error:', error)

//     return NextResponse.json(
//       {
//         error:
//           error instanceof Error
//             ? error.message
//             : 'ثبت فاکتور انجام نشد. لطفاً اطلاعات را بررسی کنید.',
//       },
//       { status: 500 },
//     )
//   }
// }

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload'
import { getServerSession } from '@/lib/get-session'
import { APIError, createLocalReq } from 'payload'
import { invoiceSchema } from '@/lib/invoice-validation'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'برای ثبت فاکتور ابتدا وارد حساب کاربری شوید.' },
        { status: 401 },
      )
    }

    const payload = await getPayload()
    const user = await payload.findByID({
      collection: 'users',
      id: session.user.id,
      depth: 0,
      overrideAccess: true,
    })

    const parsed = invoiceSchema.safeParse(await request.json().catch(() => null))

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || 'اطلاعات فاکتور معتبر نیست.',
          issues: parsed.error.issues,
        },
        { status: 400 },
      )
    }

    const body = parsed.data

    const data = {
      type: body.type,
      date: body.date,
      customerName: body.customerName,
      companyName: body.companyName || '',
      customerPhone: body.customerPhone || '',
      nationalId: body.nationalId || '',
      economicCode: body.economicCode || '',
      postalCode: body.postalCode || '',
      customerAddress: body.customerAddress || '',

      dueDate: body.dueDate || undefined,
      expiryDate: body.type === 'proforma' ? body.expiryDate || undefined : undefined,
      // شناسه‌ها در Postgres عدد هستند
      contract: body.contract ? Number(body.contract) : undefined,

      documentStatus: 'issued' as const,

      items: body.items.map((item) => ({
        ...item,
        notes: item.notes || '',
      })),
      payments: body.payments,

      discountEnabled: body.discountEnabled,
      discountAmount: body.discountAmount,
      taxEnabled: body.taxEnabled,
      taxRate: body.taxRate,
      shippingEnabled: body.shippingEnabled,
      shippingAmount: body.shippingAmount,

      notes: body.notes || '',

      showBankInfo: body.showBankInfo,
      bankName: body.bankName || '',
      accountOwner: body.accountOwner || '',
      cardNumber: body.cardNumber || '',
      shebaNumber: body.shebaNumber || '',
      accountNumber: body.accountNumber || '',
    }

    const req = await createLocalReq(
      { user, req: { headers: request.headers } },
      payload,
    )

    const doc = await payload.create({
      collection: 'invoices',
      data: data as any,
      req,
      user,
      overrideAccess: false,
    })

    return NextResponse.json(
      {
        success: true,
        doc: {
          id: doc.id,
          invoiceNumber: doc.invoiceNumber,
          total: doc.total,
          receivedAmount: doc.receivedAmount,
          refundedAmount: doc.refundedAmount,
          paidAmount: doc.paidAmount,
          remainingAmount: doc.remainingAmount,
          paymentStatus: doc.paymentStatus,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('Create invoice error:', error)

    // فقط پیام خطاهای قابل‌نمایش به کاربر برمی‌گردد
    const known = error instanceof APIError && error.status < 500

    return NextResponse.json(
      { error: known ? error.message : 'ثبت فاکتور انجام نشد. لطفاً دوباره تلاش کنید.' },
      { status: known ? error.status : 500 },
    )
  }
}