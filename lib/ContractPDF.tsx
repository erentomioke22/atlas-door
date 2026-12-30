import React from 'react'
import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer'
import { LOGO_DARK } from './invoice-logo'
import { Node, parseBody, plainText } from './rich-text'
import { COMPANY, CONTRACT_TYPES, ContractType, contractTotals, defaultClauses, fillClause, roles } from './contract-template'

const num = (v?: number | null) => (Number(v) || 0).toLocaleString('fa-IR')

const date = (value?: string | null) => {
  if (!value) return '..........'
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Tehran',
  }).format(new Date(value))
}

const METHODS: Record<string, string> = { pos: 'کارت‌خوان', cash: 'نقدی', card_transfer: 'کارت به کارت', bank_transfer: 'حواله بانکی', cheque: 'چک صیادی', other: 'سایر' }

const s = StyleSheet.create({
  page: { fontFamily: 'Vazirmatn', fontSize: 9, color: '#000', backgroundColor: '#f5f5f0', paddingTop: 30, paddingHorizontal: 48, paddingBottom: 92 },
  header: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  logo: { width: 41, height: 36, objectFit: 'contain' },
  title: { alignItems: 'center', width: 200 },
  light: { fontSize: 28, color: '#555', lineHeight: 1.5 },
  heavy: { fontSize: 24, fontWeight: 700, lineHeight: 1.5, marginTop: -10 },
  meta: { alignItems: 'flex-start', gap: 2, fontWeight: 700 },
  pair: { flexDirection: 'row-reverse', gap: 3 },
  parties: { flexDirection: 'row-reverse', gap: 16 },
  party: { flex: 1, alignItems: 'flex-end' },
  heading: { fontSize: 11, fontWeight: 700, marginTop: 8, marginBottom: 2, textAlign: 'right' },
  text: { direction: 'rtl', textAlign: 'right', alignSelf: 'stretch', lineHeight: 1.1 },
  row: { flexDirection: 'row-reverse', borderBottomWidth: 0.8, borderColor: '#000', minHeight: 22, alignItems: 'center' },
  head: { backgroundColor: '#e1e1d6', fontWeight: 700 },
  cell: { textAlign: 'center', paddingHorizontal: 4, paddingVertical: 3 },
  totals: { width: 210, marginTop: 6 },
  totalLine: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  signatures: { flexDirection: 'row-reverse', justifyContent: 'space-between', marginTop: 20 },
  sign: { width: 180, alignItems: 'center', minHeight: 90 },
  signImage: { width: 110, height: 55, objectFit: 'contain', marginTop: 4 },
  paraf: { position: 'absolute', left: 48, right: 48, bottom: 62, flexDirection: 'row-reverse', justifyContent: 'space-between', fontSize: 8, color: '#555' },
  contact: { position: 'absolute', left: 37, bottom: 12, height: 36, flexDirection: 'row', gap: 9 },
  bismillah: { textAlign: 'center', fontSize: 11, fontWeight: 700, marginBottom: 6 },
  contactText: { alignItems: 'flex-start', justifyContent: 'center' },
  contactAddress: { fontSize: 8.3, fontWeight: 700 },
  contacts: { flexDirection: 'row', gap: 14, marginTop: 2, fontSize: 9 },
  pageNumber: { position: 'absolute', bottom: 22, right: 30, fontSize: 10 },
  item: { flexDirection: 'row-reverse', gap: 4, alignSelf: 'stretch' },
})

const Field = ({ label, value }: { label: string; value?: string | null }) =>
  value ? (
    <View style={s.pair}>
      <Text style={{ fontWeight: 700 }}>{label}</Text>
      <Text>{value}</Text>
    </View>
  ) : null

const Cells = ({ values, widths, head }: { values: string[]; widths: string[]; head?: boolean }) => (
  <View style={head ? [s.row, s.head] : s.row} wrap={false}>
    {values.map((value, i) => (
      <Text key={i} style={[s.cell, { width: widths[i] }]}>{value}</Text>
    ))}
  </View>
)

export const ContractPDF = ({ data }: { data: any }) => {
  const type = (data.contractType || 'sale_service') as ContractType
  const { us, them, supplier, customer, weBuy } = roles(data)
  const t = contractTotals(data)
  const clauses = data.clauses?.length ? data.clauses : defaultClauses(type)
  const items = data.items ?? []
  const installments = data.installments ?? []
  const isCompany = data.partyType === 'company'
  const itemWidths = ['7%', '41%', '10%', '12%', '15%', '15%']
  const payWidths = ['24%', '18%', '15%', '14%', '17%', '12%']

  const renderBlock = (node: Node, key: number): React.ReactNode => {
    if (node.type === 'bulletList' || node.type === 'orderedList') {
      return (
        <View key={key}>
          {(node.content ?? []).map((item, i) => (
            <View key={i} style={s.item}>
              <Text style={{ width: 16, textAlign: 'right', direction: 'rtl' }}>{node.type === 'orderedList' ? `${num(i + 1)}.` : '•'}</Text>
              <View style={{ flex: 1 }}>{(item.content ?? []).map(renderBlock)}</View>
            </View>
          ))}
        </View>
      )
    }
    const runs = (node.content ?? []).map((run) => ({ ...run, text: fillClause(run.text ?? '\n', data) }))
    if (!runs.length) return null
    return (
      <Text key={key} style={s.text}>
        {runs.map((run, i) => (
          <Text
            key={i}
            style={{
              direction: 'rtl',
              fontWeight: run.marks?.some((m) => m.type === 'bold') ? 700 : 400,
              textDecoration: run.marks?.some((m) => m.type === 'underline') ? 'underline' : 'none',
            }}
          >
            {run.text}
          </Text>
        ))}
      </Text>
    )
  }

  // عنوان ماده از متنش جدا نمی‌شود
  const renderClause = (clause: any, i: number) => (
    <View key={i} wrap={plainText(clause.body).length > 900}>
      <Text style={s.heading}>{`ماده ${num(i + 1)} - ${fillClause(clause.title || '', data)}`}</Text>
      {(parseBody(clause.body).content ?? []).map(renderBlock)}
    </View>
  )

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <Text style={s.bismillah}>به نام خدا</Text>

        {/* عنوان سمت راست، شماره و تاریخ سمت چپ */}
        <View style={s.header}>
          <View style={s.title}>
            <Text style={s.light}>قرارداد</Text>
            <Text style={s.heavy}>{CONTRACT_TYPES[type]}</Text>
          </View>
          <View style={s.meta}>
            <Field label="شماره" value={data.contractNumber || '—'} />
            <Field label="تاریخ" value={date(data.date)} />
            {data.status === 'draft' ? <Text style={{ color: '#dc2626' }}>پیش‌نویس</Text> : null}
            {data.status === 'cancelled' ? <Text style={{ color: '#dc2626' }}>لغو شده</Text> : null}
          </View>
        </View>

        <Text style={s.text}>این قرارداد میان طرفین زیر منعقد می‌شود:</Text>
        {/* فروشنده (یا مجری) همیشه سمت راست، چه ما باشیم چه طرف مقابل */}
        <View style={[s.parties, { marginTop: 8 }, weBuy ? { flexDirection: 'row' } : {}]}>
          <View style={s.party} key="ours">
            <Text style={{ fontWeight: 700, marginBottom: 3 }}>{us}</Text>
            <Text style={s.text}>{COMPANY.name}</Text>
            <Field label="نماینده" value={COMPANY.representative} />
            <Field label="کد/شناسه ملی" value={COMPANY.nationalId} />
            <Field label="کد اقتصادی" value={COMPANY.economicCode} />
            <Field label="کد پستی" value={COMPANY.postalCode} />
            <Text style={s.text}>{COMPANY.address}</Text>
            <Text>{COMPANY.phones}</Text>
          </View>
          <View style={s.party} key="theirs">
            <Text style={{ fontWeight: 700, marginBottom: 3 }}>{them}</Text>
            <Text style={s.text}>{data.partyName}</Text>
            <Field label="نام پدر" value={isCompany ? null : data.partyFatherName} />
            <Field label="نماینده" value={isCompany ? data.partyRepresentative : null} />
            <Field label={isCompany ? 'شناسه ملی' : 'کد ملی'} value={data.partyNationalId} />
            <Field label="کد اقتصادی" value={data.partyEconomicCode} />
            <Field label="کد پستی" value={data.partyPostalCode} />
            <Field label="تماس" value={data.partyPhone} />
            {data.partyAddress ? <Text style={s.text}>{data.partyAddress}</Text> : null}
          </View>
        </View>

        {items.length ? (
          <View>
            <Text style={s.heading}>جدول اقلام و خدمات</Text>
            <Cells head widths={itemWidths} values={['ردیف', 'شرح', 'مقدار', 'واحد', 'قیمت واحد', 'جمع']} />
            {items.map((item: any, i: number) => (
              <Cells
                key={i}
                widths={itemWidths}
                values={[num(i + 1), item.description || '—', num(item.quantity), item.unit || '—', num(item.unitPrice), num(Math.round((item.quantity || 0) * (item.unitPrice || 0)))]}
              />
            ))}
            <View style={s.totals} wrap={false}>
              {[['جمع', t.subtotal], ['تخفیف', t.discount], ['مالیات بر ارزش افزوده', t.taxAmount], ['هزینه حمل', t.shipping], ['مبلغ کل (ریال)', t.total]].map(([label, value], i) => (
                <View key={i} style={[s.totalLine, i === 4 ? { fontWeight: 700, borderTopWidth: 0.8, marginTop: 2 } : {}]}>
                  <Text>{label}</Text>
                  <Text>{num(value as number)}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {installments.length ? (
          <View wrap={installments.length > 12}>
            <Text style={s.heading}>جدول پرداخت</Text>
            <Cells head widths={payWidths} values={['عنوان', 'مبلغ (ریال)', 'تاریخ', 'روش', 'شناسه صیادی', 'وضعیت']} />
            {installments.map((p: any, i: number) => (
              <Cells key={i} widths={payWidths} values={[p.title || '—', num(p.amount), date(p.dueDate), METHODS[p.method] || '—', p.sayadId || '—', p.paid ? 'تسویه شده' : '—']} />
            ))}
          </View>
        ) : null}

        {clauses.slice(0, -1).map(renderClause)}

        {data.contractTerms ? (
          <View>
            <Text style={s.heading}>توضیحات و شرایط خاص</Text>
            {String(data.contractTerms).split('\n').filter(Boolean).map((line, j) => (
              <Text key={j} style={s.text}>{line}</Text>
            ))}
          </View>
        ) : null}

        {/* ماده آخر همراه امضاها می‌ماند تا امضا تنها در یک صفحه نیفتد */}
        <View wrap={false}>
          {clauses.length ? renderClause(clauses[clauses.length - 1], clauses.length - 1) : null}
          <View style={s.signatures}>
            {(weBuy
              ? [[`امضا و اثر انگشت ${them}`, data.customerSignature], [`امضا و مهر ${us}`, data.sellerSignature]]
              : [[`امضا و مهر ${us}`, data.sellerSignature], [`امضا و اثر انگشت ${them}`, data.customerSignature]]
            ).map(([label, media]: any) => (
              <View key={label} style={s.sign}>
                <Text style={{ fontWeight: 700 }}>{label}</Text>
                {media?.url ? <Image src={media.url} style={s.signImage} /> : null}
              </View>
            ))}
          </View>
          <View style={s.signatures}>
            <Field label="شاهد اول" value={data.witness1 || '..........................'} />
            <Field label="شاهد دوم" value={data.witness2 || '..........................'} />
          </View>
        </View>

        <View style={s.paraf} fixed>
          <Text>{`امضای ${supplier}`}</Text>
          <Text>{`امضای ${customer}`}</Text>
        </View>
        <View style={s.contact} fixed>
          <Image src={LOGO_DARK} style={s.logo} />
          <View style={s.contactText}>
            <Text style={s.contactAddress}>{COMPANY.address}</Text>
            <View style={s.contacts}>
              <Text>{COMPANY.website}</Text>
              <Text>{COMPANY.phones}</Text>
            </View>
          </View>
        </View>
        <Text fixed style={s.pageNumber} render={({ pageNumber }) => num(pageNumber)} />
      </Page>
    </Document>
  )
}
