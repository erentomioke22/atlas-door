import { Document, Page, Text, View, Image, StyleSheet, Svg, Path } from '@react-pdf/renderer'
import QRCode from 'qrcode'

import { getInvoiceTitle } from './invoice-labels'
import { LOGO_DARK } from './invoice-logo'

/* ───────── تنظیمات ───────── */
const SELLER = {
  address: 'تهران - اتوبان آزادگان - بازار بزرگ آهن - فاز ۳ مرکزی - پلاک ۶۸۲',
  website: 'atlasdoors.ir',
  phones: '0990 119 6140 - 0935 494 1488',
}

/* دامنه‌ای که QR به آن اشاره می‌کند */
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://atlasdoors.ir').replace(/\/$/, '')

/* QR دانلود همین فاکتور؛ بدون نیاز به عملیات async */
const DownloadQR = ({ token }: { token: string }) => {
  const { modules } = QRCode.create(`${SITE_URL}/api/public-invoices/${token}`, {
    errorCorrectionLevel: 'L',
  })
  let path = ''
  for (let y = 0; y < modules.size; y++) {
    for (let x = 0; x < modules.size; x++) {
      if (modules.get(y, x)) path += `M${x} ${y}h1v1h-1z`
    }
  }
  return (
    <Svg viewBox={`0 0 ${modules.size} ${modules.size}`} style={{ width: 36, height: 36 }}>
      <Path d={path} fill="#000000" />
    </Svg>
  )
}

type PDFItem = {
  description?: string | null
  notes?: string | null
  quantity?: number | null
  unit?: string | null
  unitPrice?: number | null
}

type PDFPayment = {
  type?: 'payment' | 'refund' | null
  amount?: number | null
  paymentDate?: string | null
  method?: string | null
  trackingNumber?: string | null
  description?: string | null
}

type PDFMedia = { url?: string | null; filename?: string | null } | string | number | null

export type InvoicePDFData = {
  invoiceNumber?: string | null
  type?: string | null
  customerName?: string | null
  companyName?: string | null
  customerPhone?: string | null
  nationalId?: string | null
  economicCode?: string | null
  postalCode?: string | null
  customerAddress?: string | null

  date?: string | null
  dueDate?: string | null
  expiryDate?: string | null

  items?: PDFItem[] | null
  payments?: PDFPayment[] | null

  discountEnabled?: boolean | null
  discountAmount?: number | null
  taxEnabled?: boolean | null
  taxRate?: number | null
  shippingEnabled?: boolean | null
  shippingAmount?: number | null

  total?: number | null
  receivedAmount?: number | null
  refundedAmount?: number | null
  paidAmount?: number | null
  remainingAmount?: number | null

  documentStatus?: string | null
  enablePublicLink?: boolean | null
  publicAccessToken?: string | null
  notes?: string | null

  showBankInfo?: boolean | null
  bankName?: string | null
  accountOwner?: string | null
  cardNumber?: string | null
  shebaNumber?: string | null
  accountNumber?: string | null

  showSignatures?: boolean | null
  sellerSignature?: PDFMedia
  customerSignature?: PDFMedia
}

const paymentMethodLabels: Record<string, string> = {
  cash: 'نقدی',
  card_transfer: 'کارت به کارت',
  pos: 'کارت‌خوان',
  bank_transfer: 'حواله بانکی',
  cheque: 'چک',
  other: 'سایر',
}

const num = (value?: number | null) => (Number(value) || 0).toLocaleString('fa-IR')

const formatIranDate = (value?: string | null) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tehran',
  }).format(date)
}

const getMediaURL = (media?: PDFMedia): string | undefined =>
  media && typeof media === 'object' ? media.url || undefined : undefined

/* همان منطق calculateInvoice، تا پیش‌نمایش قبل از ذخیره هم درست باشد */
const getTotals = (data: InvoicePDFData) => {
  const items = Array.isArray(data.items) ? data.items : []
  const payments = Array.isArray(data.payments) ? data.payments : []
  const positive = (v: unknown) => Math.max(0, Number(v) || 0)

  const subtotal = Math.round(
    items.reduce((sum, i) => sum + positive(i.quantity) * positive(i.unitPrice), 0),
  )
  const discount = data.discountEnabled ? Math.min(subtotal, positive(data.discountAmount)) : 0
  const taxRate = Math.min(100, positive(data.taxRate))
  const tax = data.taxEnabled ? Math.round(((subtotal - discount) * taxRate) / 100) : 0
  const shipping = data.shippingEnabled ? positive(data.shippingAmount) : 0
  const total = subtotal - discount + tax + shipping
  const paid = payments.reduce(
    (sum, p) => sum + (p.type === 'refund' ? -1 : 1) * positive(p.amount),
    0,
  )
  const remaining = data.documentStatus === 'cancelled' ? 0 : Math.max(0, total - paid)

  return { subtotal, discount, taxRate, tax, shipping, total, paid, remaining }
}

const formatLongDate = (value?: string | null) => {
  if (!value) return ['—']
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return [value]
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Tehran',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return [get('day'), get('month'), get('year')]
}

/* AT-000026 ← ۲۶ */
const shortNumber = (value?: string | null) => {
  const digits = value?.match(/\d+$/)?.[0]
  return digits ? Number(digits).toLocaleString('fa-IR', { useGrouping: false }) : '—'
}

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Vazirmatn',
    fontSize: 10,
    color: '#000000',
    backgroundColor: '#f5f5f0',
    paddingTop: 24,
    paddingHorizontal: 48,
  },

  top: { height: 78 },
  logo: { position: 'absolute', right: 0, top: 4, width: 58, height: 50, objectFit: 'contain' },
  titleBox: { position: 'absolute', left: -8, top: -8, width: 130, alignItems: 'center' },
  titleLight: { fontSize: 26, color: '#555555', lineHeight: 1.5 },
  titleBold: { fontSize: 30, fontWeight: 700, lineHeight: 1.5, marginTop: -10 },

  parties: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    minHeight: 62,
    marginBottom: 8,
  },
  customer: { alignItems: 'flex-end', maxWidth: 300 },
  heading: { fontSize: 11, fontWeight: 700, marginBottom: 4 },
  customerLine: { fontSize: 9.5, color: '#444444' },
  numberBox: { alignItems: 'flex-end', marginTop: 4 },
  numberLine: { flexDirection: 'row-reverse', gap: 3, fontSize: 11, fontWeight: 700 },

  paragraph: { direction: 'rtl', alignSelf: 'stretch' },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    minHeight: 24,
    borderBottomWidth: 0.8,
    borderColor: '#000000',
  },
  headRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    height: 24,
    backgroundColor: '#e1e1d6',
    fontWeight: 700,
  },
  colIndex: { width: '7%', textAlign: 'center' },
  colItem: { width: '37%', paddingHorizontal: 8, paddingVertical: 3 },
  colQty: { width: '9%', textAlign: 'center' },
  colUnit: { width: '13%', textAlign: 'center' },
  colPrice: { width: '17%', textAlign: 'center' },
  colTotal: { width: '17%', textAlign: 'center' },
  notes: { fontSize: 8, color: '#555555', textAlign: 'right' },
  small: { fontSize: 7.5, color: '#555555' },

  summary: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 },
  transactions: { width: 270, paddingTop: 4 },
  transaction: { flexDirection: 'row-reverse', marginBottom: 2, fontSize: 8.5 },
  totals: { width: 190 },
  totalLine: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 0.5,
  },
  bold: { fontWeight: 700 },
  money: { flexDirection: 'row-reverse', alignItems: 'center', gap: 3 },
  grand: { borderTopWidth: 0.8, borderColor: '#000000', marginTop: 2, paddingTop: 2 },

  bottom: { position: 'absolute', left: 48, right: 48, bottom: 12 },
  info: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  signatures: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    height: 78,
  },
  signBox: { width: 130, alignItems: 'center' },
  signImage: { width: 100, height: 46, marginTop: 4, objectFit: 'contain' },
  contact: { height: 36, marginLeft: -11, flexDirection: 'row', gap: 9 },
  contactText: { alignItems: 'flex-start', justifyContent: 'center' },
  contactAddress: { fontSize: 8.3, fontWeight: 700 },
  contacts: { flexDirection: 'row', gap: 14, marginTop: 2, fontSize: 9 },
  bank: { width: 210, alignItems: 'flex-end' },
  bankLine: { fontSize: 9 },
  terms: { width: 180, alignItems: 'flex-end' },
  termText: { fontSize: 8.5, lineHeight: 1.6, textAlign: 'right' },
  pageNumber: { position: 'absolute', bottom: 22, right: 30, fontSize: 10 },
  cancelled: {
    textAlign: 'center',
    color: '#dc2626',
    fontWeight: 700,
    fontSize: 12,
    marginBottom: 6,
  },
})

export const InvoicePage = ({ data }: { data: InvoicePDFData }) => {
  const s = styles
  const unit = 'ریال'
  const items = Array.isArray(data.items) ? data.items : []
  const payments = Array.isArray(data.payments) ? data.payments : []
  const t = getTotals(data)
  const isPurchase = data.type === 'purchase' || data.type === 'purchase_return'

  const title = getInvoiceTitle(data.type || 'sale')
  const [firstWord, ...rest] = data.type === 'proforma' ? ['پیش', 'فاکتور'] : title.split(' ')

  const address = data.customerAddress
  const codes = (
    [
      ['کد/شناسه ملی', data.nationalId],
      ['کد اقتصادی', data.economicCode],
      ['کد پستی', data.postalCode],
    ] as const
  ).filter(([, value]) => value)
  const terms = data.notes ? [data.notes] : []

  // ارتفاع رزروشده برای امضا و پاصفحه؛ با متن طولانی بیشتر می‌شود
  const termLines = terms
    .join('\n')
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / 40)), 0)
  const bankLines = data.showBankInfo
    ? [
        data.bankName,
        data.accountOwner,
        data.cardNumber,
        data.accountNumber,
        data.shebaNumber,
      ].filter(Boolean)
    : []
  const infoLines = Math.max(bankLines.length * 14.5, terms.length ? termLines * 13.6 : 0)
  const infoHeight = infoLines || data.showBankInfo ? infoLines + 28 : 0
  const bottomHeight =
    infoHeight +
    36 +
    (data.showSignatures ? 78 : 0) +
    (data.documentStatus === 'cancelled' ? 26 : 0)

  const money = (value: number, size = 10) => (
    <View style={s.money}>
      <Text style={{ fontSize: size }}>{num(value)}</Text>
      <Text style={{ fontSize: Math.max(7, size * 0.6) }}>{unit}</Text>
    </View>
  )

  const totalLine = (label: string, value: number) => (
    <View style={s.totalLine}>
      <Text style={s.bold}>{label}</Text>
      {money(value)}
    </View>
  )

  const renderRow = (item: PDFItem, index: number) => (
    <View key={index} style={s.row} wrap={false}>
      <Text style={s.colIndex}>{num(index + 1)}</Text>
      <View style={s.colItem}>
        <Text style={[s.paragraph, { textAlign: 'right' }]}>{item.description || '—'}</Text>
        {item.notes ? <Text style={[s.notes, s.paragraph]}>{item.notes}</Text> : null}
      </View>
      <Text style={s.colQty}>{num(item.quantity)}</Text>
      <Text style={s.colUnit}>{item.unit || '—'}</Text>
      <Text style={s.colPrice}>{num(item.unitPrice)}</Text>
      <Text style={s.colTotal}>
        {num(Math.round((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0)))}
      </Text>
    </View>
  )

  // فقط یک بار و در صفحه آخر
  const summary = (
    <View style={s.summary}>
      <View style={s.totals}>
        {totalLine('جمع اقلام', t.subtotal)}
        {t.discount > 0 ? totalLine('تخفیف', t.discount) : null}
        <View style={s.totalLine}>
          <View style={s.money}>
            <Text style={s.bold}>مالیات</Text>
            <Text style={s.bold}>{`${num(data.taxEnabled ? t.taxRate : 0)}٪`}</Text>
          </View>
          {money(t.tax)}
        </View>
        {t.shipping > 0 ? totalLine('هزینه حمل', t.shipping) : null}
        <View style={[s.totalLine, s.grand, s.bold]}>
          <Text style={{ fontSize: 13 }}>مبلغ کل</Text>
          {money(t.total, 13)}
        </View>
        {payments.length > 0 ? (
          <>
            {totalLine('مجموع پرداختی', t.paid)}
            {totalLine('مانده', t.remaining)}
          </>
        ) : null}
      </View>
    </View>
  )

  const transactions =
    payments.length > 0 ? (
      <View style={s.transactions}>
        <Text style={[s.heading, { textAlign: 'right' }]}>تراکنش‌ها</Text>
        {payments.map((p, index) => (
          <View key={index} style={s.transaction}>
            <Text style={{ width: '36%', textAlign: 'right' }}>
              {p.type === 'refund'
                ? 'برگشت وجه'
                : isPurchase
                  ? 'پرداخت به فروشنده'
                  : 'دریافت از مشتری'}
            </Text>
            <Text style={{ width: '23%', textAlign: 'center' }}>
              {formatIranDate(p.paymentDate)}
            </Text>
            <Text style={{ width: '20%', textAlign: 'center' }}>
              {p.method ? paymentMethodLabels[p.method] || p.method : '—'}
            </Text>
            <Text style={{ width: '21%', textAlign: 'left' }}>{num(p.amount)}</Text>
          </View>
        ))}
      </View>
    ) : (
      <View style={s.transactions} />
    )

  const lastIndex = items.length - 1

  return (
    <Page size="A4" style={[s.page, { paddingBottom: bottomHeight + 20 }]}>
      {/* سربرگ؛ در همه صفحه‌ها تکرار می‌شود */}
      <View fixed>
        <View style={s.top}>
          <Image src={LOGO_DARK} style={s.logo} />
          <View style={s.titleBox}>
            {rest.length ? <Text style={s.titleLight}>{firstWord}</Text> : null}
            <Text style={s.titleBold}>{rest.length ? rest.join(' ') : firstWord}</Text>
          </View>
        </View>

        <View style={s.parties}>
          <View style={s.customer}>
            <Text style={s.heading}>طرف حساب</Text>
            <Text style={s.customerLine}>{data.customerName || '—'}</Text>
            {data.companyName ? <Text style={s.customerLine}>{data.companyName}</Text> : null}
            {address ? (
              <Text style={[s.customerLine, s.paragraph, { textAlign: 'right' }]}>{address}</Text>
            ) : null}
            {data.customerPhone ? <Text style={s.customerLine}>{data.customerPhone}</Text> : null}
            {codes.map(([label, value]) => (
              <View key={label} style={{ flexDirection: 'row-reverse', gap: 3 }}>
                <Text style={s.customerLine}>{label}</Text>
                <Text style={s.customerLine}>{value}</Text>
              </View>
            ))}
          </View>
          <View style={s.numberBox}>
            <View style={s.numberLine}>
              <Text>فاکتور شماره</Text>
              <Text>{shortNumber(data.invoiceNumber)}</Text>
            </View>
            <View style={[s.numberLine, { marginTop: 3 }]}>
              {formatLongDate(data.date).map((part, i) => (
                <Text key={i}>{part}</Text>
              ))}
            </View>
            {(
              [
                ['سررسید', data.dueDate],
                ['اعتبار تا', data.type === 'proforma' ? data.expiryDate : null],
              ] as const
            ).map(([label, value]) =>
              value ? (
                <View
                  key={label}
                  style={[s.numberLine, { marginTop: 2, fontSize: 9, fontWeight: 400 }]}
                >
                  <Text>{label}</Text>
                  <Text>{formatIranDate(value)}</Text>
                </View>
              ) : null,
            )}
          </View>
        </View>

        <View style={s.headRow}>
          <Text style={s.colIndex}>ردیف</Text>
          <Text style={[s.colItem, { textAlign: 'right' }]}>شرح کالا / خدمات</Text>
          <Text style={s.colQty}>مقدار</Text>
          <Text style={s.colUnit}>واحد</Text>
          <Text style={s.colPrice}>قیمت واحد</Text>
          <Text style={s.colTotal}>جمع</Text>
        </View>
      </View>

      {/* هر صفحه که پر شود، ادامه جدول خودکار به صفحه بعد می‌رود */}
      {items.map((item, index) => {
        // ردیف آخر همراه جمع‌ها می‌ماند تا جمع‌ها تنها به صفحه بعد نروند
        return index === lastIndex ? (
          <View key={index} wrap={payments.length > 8}>
            {renderRow(item, index)}
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 190, marginLeft: 'auto' }}>{summary}</View>
              <View style={{ position: 'absolute', left: 0, top: 8 }}>{transactions}</View>
            </View>
          </View>
        ) : (
          renderRow(item, index)
        )
      })}
      {items.length === 0 ? summary : null}

      {/* اطلاعات پرداخت، امضا و نشانی؛ در همه صفحه‌ها تکرار می‌شود */}
      <View style={s.bottom} fixed>
        {data.documentStatus === 'cancelled' ? (
          <Text style={s.cancelled}>این فاکتور لغو شده است.</Text>
        ) : null}
        <View style={[s.info, { height: infoHeight }]}>
          <View style={s.bank}>
            {data.showBankInfo ? (
              <>
                <Text style={s.heading}>اطلاعات پرداخت</Text>
                {[
                  data.bankName,
                  data.accountOwner,
                  data.cardNumber,
                  data.accountNumber,
                  data.shebaNumber,
                ]
                  .filter(Boolean)
                  .map((value, i) => (
                    <Text key={i} style={s.bankLine}>
                      {value}
                    </Text>
                  ))}
              </>
            ) : null}
          </View>
          <View style={s.terms}>
            {terms.length ? <Text style={s.heading}>شرایط و توضیحات</Text> : null}
            {terms.map((text, i) => (
              <Text key={i} style={[s.termText, s.paragraph]}>
                {text}
              </Text>
            ))}
          </View>
        </View>
        {data.showSignatures ? (
          <View style={s.signatures}>
            {[
              { label: 'امضا یا مهر فروشنده', url: getMediaURL(data.sellerSignature) },
              { label: 'امضا یا مهر خریدار', url: getMediaURL(data.customerSignature) },
            ].map(({ label, url }) => (
              <View key={label} style={s.signBox}>
                <Text style={s.bold}>{label}</Text>
                {url ? <Image src={url} style={s.signImage} /> : null}
              </View>
            ))}
          </View>
        ) : null}
        <View style={s.contact}>
          {data.publicAccessToken && data.enablePublicLink !== false ? (
            <DownloadQR token={data.publicAccessToken} />
          ) : null}
          <View style={s.contactText}>
            <Text style={s.contactAddress}>{SELLER.address}</Text>
            <View style={s.contacts}>
              <Text>{SELLER.website}</Text>
              <Text>{SELLER.phones}</Text>
            </View>
          </View>
        </View>
      </View>

      <Text fixed style={s.pageNumber} render={({ subPageNumber }) => num(subPageNumber)} />
    </Page>
  )
}

export const InvoicePDF = ({ data }: { data: InvoicePDFData }) => (
  <Document>
    <InvoicePage data={data} />
  </Document>
)
