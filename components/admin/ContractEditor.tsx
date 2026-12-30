'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useConfig, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import moment from 'moment-jalaali'
import { LOGO_DARK } from '@/lib/invoice-logo'
import { COMPANY, CONTRACT_TYPES, ContractType, contractTotals, defaultClauses, fillClause, roles } from '@/lib/contract-template'
import { Amount, JalaliInput } from './InvoiceEditor'
import { SignatureBox } from './SignatureBox'
import { ClauseEditor } from './ClauseEditor'
import { plainText } from '@/lib/rich-text'
import { editorCSS } from './invoice-editor.css'

const UNITS = ['عدد', 'متر مربع', 'متر طول', 'کیلوگرم', 'دستگاه', 'سرویس']
const newKey = () => Math.random().toString(36).slice(2)
const today = () => `${moment().format('YYYY-MM-DD')}T00:00:00.000Z`
const keyed = (rows: any[] = []) => rows.map((row) => ({ ...row, key: row.id ?? newKey() }))
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v ?? null)

const empty = (): any => ({
  contractType: 'sale_service', ourSide: 'supplier', status: 'draft', date: today(), partyType: 'person',
  partyName: '', items: keyed([{ description: '', quantity: 1, unit: 'عدد', unitPrice: null }]),
  discountAmount: 0, taxRate: 10, installments: [], deliveryDays: 15, warrantyPeriod: '۱۲ ماه', penaltyCap: 10,
  clauses: keyed(defaultClauses('sale_service')),
})

const fromDoc = (doc: any) => ({
  ...empty(), ...doc,
  items: keyed(doc.items), installments: keyed(doc.installments), clauses: keyed(doc.clauses),
  relatedInvoice: idOf(doc.relatedInvoice),
})

const toBody = (c: any) => {
  const { key: _k, id, createdAt, updatedAt, createdBy, total, taxAmount, contractNumber, ...body } = c
  const strip = (rows: any[]) => rows.map(({ key, ...row }) => row)
  return {
    ...body,
    items: strip(c.items), installments: strip(c.installments), clauses: strip(c.clauses),
    relatedInvoice: idOf(c.relatedInvoice),
    sellerSignature: idOf(c.sellerSignature), customerSignature: idOf(c.customerSignature),
  }
}

const extraCSS = `
.ie-bismillah { text-align: center; font-weight: 700; font-size: 16px; margin: 0 0 8px; }
.ie-number { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.ie-number .ie-date { display: flex; align-items: center; gap: 8px; }
.ie-paper .ie-number input { width: 120px; }
.ie-paper footer.ie-foot { flex-direction: row; direction: ltr; justify-content: flex-start; align-items: center; gap: 12px; }
.ie-foot img { width: 46px; }
.ie-foot div { display: flex; flex-direction: column; direction: rtl; align-items: flex-end; }
.ie-bold { font-weight: 700; }
.ie-underline { text-decoration: underline; }
.ie-clause { border-bottom: 1px solid #c9c9c0; padding: 10px 0; }
.ie-clause-head { display: flex; align-items: center; gap: 6px; }
.ie-clause-head b { white-space: nowrap; }
.ie-editor { border: 1px solid #c9c9c0; border-radius: 6px; margin-top: 6px; background: #fff; }
.ie-tools { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-bottom: 1px solid #e1e1d6; }
.ie .ie-tools button { padding: 2px 10px; }
.ie .ie-tools button.ie-on { background: #0d9488; color: #fff; }
.ie-paper .ie-tools select { width: auto; margin-inline-start: auto; }
.ie-rich { min-height: 60px; padding: 8px 12px; line-height: 1.9; outline: none; text-align: right; }
.ie-rich:focus { box-shadow: inset 0 0 0 2px #0d9488; }
.ie-rich p { margin: 0; }
.ie-rich ul, .ie-rich ol { margin: 0; padding-inline-start: 24px; }
.ie-rich ul { list-style: disc; }
.ie-rich ol { list-style: persian; }

.ie-preview { font-size: 12px; color: #444; white-space: pre-line; line-height: 1.9; }
.ie-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px 20px; margin-bottom: 24px; }
.ie-grid label { display: flex; flex-direction: column; font-size: 12px; color: #555; }
.ie-pay { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; border-bottom: 1px solid #c9c9c0; padding: 6px 0; }
`

export const ContractEditor = () => {
  const { id: documentId } = useDocumentInfo()
  const { config } = useConfig()
  const api = config.routes.api
  const router = useRouter()

  const [id, setId] = useState<any>(documentId)
  const [c, setContract] = useState<any>(empty)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [invoices, setInvoices] = useState<any[]>([])
  const loaded = useRef<any>(undefined)
  const clausesEdited = useRef(false)

  useEffect(() => {
    if (documentId && String(documentId) === String(loaded.current)) return
    loaded.current = documentId
    clausesEdited.current = Boolean(documentId)
    setId(documentId)
    setDirty(false)
    setError('')
    if (!documentId) return setContract(empty())
    setBusy(true)
    fetch(`${api}/contracts/${documentId}?depth=1`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((doc) => setContract(fromDoc(doc)))
      .catch(() => {
        setError('قرارداد بارگذاری نشد. صفحه را دوباره باز کنید.')
        loaded.current = 'failed'
        setId('failed')
      })
      .finally(() => setBusy(false))
  }, [api, documentId])

  useEffect(() => {
    fetch(`${api}/invoices?limit=50&depth=0&sort=-createdAt`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((r) => setInvoices(r.docs ?? []))
      .catch(() => {})
  }, [api])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const change = (patch: any) => {
    setContract((prev: any) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
    setDirty(true)
    setMessage('')
  }
  const changeRow = (list: string, key: string, patch: any) => {
    if (list === 'clauses') clausesEdited.current = true
    change((prev: any) => ({ [list]: prev[list].map((r: any) => (r.key === key ? { ...r, ...patch } : r)) }))
  }
  const removeRow = (list: string, key: string) => {
    if (list === 'clauses') clausesEdited.current = true
    change((prev: any) => ({ [list]: prev[list].filter((r: any) => r.key !== key) }))
  }
  const addRow = (list: string, row: any) => change((prev: any) => ({ [list]: [...prev[list], ...keyed([row])] }))
  const moveRow = (list: string, index: number, step: number) => {
    if (list === 'clauses') clausesEdited.current = true
    change((prev: any) => {
      const rows = [...prev[list]]
      if (!rows[index + step]) return {}
      ;[rows[index], rows[index + step]] = [rows[index + step], rows[index]]
      return { [list]: rows }
    })
  }

  const setType = (contractType: ContractType) => {
    const replace = !clausesEdited.current || window.confirm('بندها با متن پیش‌فرض این نوع قرارداد جایگزین شوند؟')
    change(replace ? { contractType, clauses: keyed(defaultClauses(contractType)) } : { contractType })
    if (replace) clausesEdited.current = false
  }

  const importInvoice = async (invoiceId: string) => {
    if (!invoiceId) return change({ relatedInvoice: null })
    if (c.installments.length && !window.confirm('اقلام و جدول پرداخت با اطلاعات فاکتور جایگزین شوند؟')) return
    const r = await fetch(`${api}/invoices/${invoiceId}?depth=0`, { credentials: 'same-origin' })
    if (!r.ok) return setError('فاکتور خوانده نشد.')
    const inv = await r.json()
    const number = Number(inv.invoiceNumber?.match(/\d+$/)?.[0] ?? inv.id).toLocaleString('fa-IR', { useGrouping: false })

    // آنچه در فاکتور دریافت شده «تسویه شده» می‌آید و مانده یک قسط جدید می‌شود
    const payments: any[] = inv.payments ?? []
    const received = payments.reduce((sum, p) => sum + (p.type === 'refund' ? -1 : 1) * p.amount, 0)
    const settled = payments.some((p) => p.type === 'refund')
      ? received > 0 ? [{ amount: received, dueDate: null, method: 'other' }] : []
      : payments.map((p) => ({ amount: p.amount, dueDate: p.paymentDate, method: p.method || 'other' }))
    const installments: any[] = settled.map((p) => ({ ...p, title: `دریافت طبق فاکتور ${number}`, paid: true, sayadId: '' }))
    const rest = (inv.total ?? 0) - received
    if (rest > 0) installments.push({ title: 'مانده قرارداد', amount: rest, dueDate: inv.dueDate ?? null, method: 'cheque', paid: false, sayadId: '' })

    change({
      installments: keyed(installments),
      shippingAmount: inv.shippingEnabled ? inv.shippingAmount : 0,
      relatedInvoice: inv.id,
      ourSide: String(inv.type).startsWith('purchase') ? 'customer' : 'supplier',
      partyName: inv.companyName || inv.customerName,
      partyType: inv.companyName ? 'company' : 'person',
      partyRepresentative: inv.companyName ? inv.customerName : '',
      partyNationalId: inv.nationalId, partyEconomicCode: inv.economicCode, partyPostalCode: inv.postalCode,
      partyPhone: inv.customerPhone, partyAddress: inv.customerAddress,
      items: keyed((inv.items ?? []).map(({ description, quantity, unit, unitPrice }: any) => ({ description, quantity, unit, unitPrice }))),
      discountAmount: inv.discountEnabled ? inv.discountAmount : 0,
      taxRate: inv.taxEnabled ? inv.taxRate : 0,
    })
  }

  const t = contractTotals(c)

  const split = (parts: [string, number][]) => {
    let used = 0
    change({
      installments: keyed(parts.map(([title, percent], i) => {
        const amount = i === parts.length - 1 ? t.total - used : Math.round((t.total * percent) / 100)
        used += amount
        return { title, amount, dueDate: i ? null : c.date, method: i ? 'cheque' : 'card_transfer', sayadId: '' }
      })),
    })
  }

  const save = async () => {
    setError('')
    if (!c.partyName?.trim()) return setError('نام طرف قرارداد را وارد کنید.'), null
    setBusy(true)
    try {
      const r = await fetch(`${api}/contracts${id ? `/${id}` : ''}?depth=1`, {
        method: id ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toBody(c)),
      })
      const result = await r.json().catch(() => ({}))
      if (!r.ok) return setError(result.errors?.[0]?.message || 'ذخیره انجام نشد.'), null
      const doc = result.doc ?? result
      setContract(fromDoc(doc))
      setId(doc.id)
      setDirty(false)
      setMessage('قرارداد ذخیره شد.')
      if (!id) {
        loaded.current = doc.id
        router.replace(`${config.routes.admin}/collections/contracts/${doc.id}` as any)
      }
      return doc.id
    } catch {
      return setError('ارتباط با سرور برقرار نشد.'), null
    } finally {
      setBusy(false)
    }
  }

  const download = async () => {
    const target = !id || dirty ? await save() : id
    if (!target) return
    const r = await fetch(`${api}/contracts/${target}/pdf`, { credentials: 'same-origin' })
    if (!r.ok) return setError('دانلود انجام نشد.')
    const url = URL.createObjectURL(await r.blob())
    const link = Object.assign(document.createElement('a'), { href: url, download: `contract-${target}.pdf` })
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const { us, them, weBuy } = roles(c)
  const isCompany = c.partyType === 'company'

  const input = (name: string, label: string, ltr = false) => (
    <input aria-label={label} placeholder={label} dir={ltr ? 'ltr' : undefined} style={ltr ? { textAlign: 'right' } : undefined}
      value={c[name] ?? ''} onChange={(e) => change({ [name]: e.target.value })} />
  )
  const amount = (name: string, label: string) => (
    <label>{label}<Amount aria-label={label} value={c[name] ?? null} onChange={(v) => change({ [name]: v })} /></label>
  )
  const arrows = (list: string, index: number, key: string) => (
    <>
      <button type="button" className="ie-handle" aria-label="بالا" onClick={() => moveRow(list, index, -1)}>↑</button>
      <button type="button" className="ie-handle" aria-label="پایین" onClick={() => moveRow(list, index, 1)}>↓</button>
      <button type="button" className="ie-remove" aria-label="حذف" onClick={() => removeRow(list, key)}>×</button>
    </>
  )
  const buttons = (
    <>
      <button type="button" className="ie-primary" disabled={busy || id === 'failed'} onClick={() => void save()}>ذخیره</button>
      <button type="button" disabled={busy || id === 'failed'} onClick={() => void download()}>{!id || dirty ? 'ذخیره و دانلود PDF' : 'دانلود PDF'}</button>
      <span className="ie-status">{error || message || (dirty ? 'تغییرات ذخیره نشده‌اند' : '')}</span>
    </>
  )

  return (
    <div className="ie" dir="rtl">
      <style>{editorCSS + extraCSS}</style>

      <div className="ie-bar">
        {buttons}
        <label>نقش ما{' '}
          <select value={weBuy ? 'customer' : 'supplier'} disabled={c.contractType === 'purchase'} onChange={(e) => change({ ourSide: e.target.value })}>
            <option value="supplier">فروشنده / مجری هستیم</option>
            <option value="customer">خریدار / کارفرما هستیم</option>
          </select>
        </label>
        <label>وضعیت{' '}
          <select value={c.status} onChange={(e) => change({ status: e.target.value })}>
            <option value="draft">پیش‌نویس</option><option value="final">نهایی</option><option value="cancelled">لغو شده</option>
          </select>
        </label>
        <label>از فاکتور{' '}
          <select value={c.relatedInvoice ?? ''} onChange={(e) => void importInvoice(e.target.value)}>
            <option value="">—</option>
            {invoices.map((i) => <option key={i.id} value={i.id}>{`${i.invoiceNumber} - ${i.customerName}`}</option>)}
          </select>
        </label>
      </div>
      {error && <ul className="ie-errors" role="alert"><li>{error}</li></ul>}

      <div className="ie-scroll">
        <div className="ie-paper">
          <p className="ie-bismillah">به نام خدا</p>
          <header className="ie-between">
            <div className="ie-title">
              <span>قرارداد</span>
              <select aria-label="نوع قرارداد" value={c.contractType} onChange={(e) => setType(e.target.value as ContractType)} style={{ fontSize: 22, fontWeight: 700 }}>
                {Object.entries(CONTRACT_TYPES).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            </div>
            <div className="ie-number">
              <b>شماره {c.contractNumber || '—'}</b>
              <label className="ie-date">تاریخ <JalaliInput label="تاریخ قرارداد" value={c.date} onChange={(v) => change({ date: v })} /></label>
              {c.status !== 'final' && <b style={{ color: '#dc2626' }}>{c.status === 'draft' ? 'پیش‌نویس' : 'لغو شده'}</b>}
            </div>
          </header>

          <section className="ie-between">
            <div className="ie-block">
              <h3>{them}</h3>
              <select aria-label="حقیقی یا حقوقی" value={c.partyType} onChange={(e) => change({ partyType: e.target.value })}>
                <option value="person">شخص حقیقی</option><option value="company">شخص حقوقی</option>
              </select>
              {input('partyName', isCompany ? 'نام شرکت' : 'نام و نام خانوادگی')}
              {isCompany ? input('partyRepresentative', 'نماینده / مدیرعامل') : input('partyFatherName', 'نام پدر')}
              {input('partyNationalId', isCompany ? 'شناسه ملی' : 'کد ملی', true)}
              {input('partyEconomicCode', 'کد اقتصادی', true)}
              {input('partyPostalCode', 'کد پستی', true)}
              {input('partyPhone', 'تماس', true)}
              {input('partyAddress', 'نشانی')}
            </div>
            <div className="ie-block ie-meta">
              <h3>{us}</h3>
              <span>{COMPANY.name}</span>
              <small>{COMPANY.address}</small>
            </div>
          </section>

          <div className="ie-grid">
            <label>موضوع قرارداد{input('subject', 'مثلاً فروش و نصب درب شیشه‌ای سکوریت')}</label>
            <label>محل اجرا{input('projectAddress', 'اگر خالی باشد، نشانی طرف')}</label>
          </div>

          <table className="ie-table">
            <thead><tr><th style={{ width: '12%' }}>ردیف</th><th>شرح</th><th style={{ width: '9%' }}>مقدار</th><th style={{ width: '13%' }}>واحد</th><th style={{ width: '16%' }}>قیمت واحد</th><th style={{ width: '16%' }}>جمع</th></tr></thead>
            <tbody>
              {c.items.map((item: any, i: number) => (
                <tr key={item.key}>
                  <td className="ie-index">{(i + 1).toLocaleString('fa-IR')}{arrows('items', i, item.key)}</td>
                  <td className="ie-desc"><input aria-label="شرح" placeholder="نام کالا یا خدمت" value={item.description ?? ''} onChange={(e) => changeRow('items', item.key, { description: e.target.value })} /></td>
                  <td data-label="مقدار"><Amount aria-label="مقدار" value={item.quantity ?? null} onChange={(v) => changeRow('items', item.key, { quantity: v })} /></td>
                  <td data-label="واحد"><select aria-label="واحد" value={item.unit ?? ''} onChange={(e) => changeRow('items', item.key, { unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></td>
                  <td data-label="قیمت واحد"><Amount aria-label="قیمت واحد" value={item.unitPrice ?? null} onChange={(v) => changeRow('items', item.key, { unitPrice: v })} /></td>
                  <td data-label="جمع" className="ie-row-total">{Math.round((item.quantity || 0) * (item.unitPrice || 0)).toLocaleString('en-US')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="ie-add" onClick={() => addRow('items', { description: '', quantity: 1, unit: 'عدد', unitPrice: null })}>+ افزودن ردیف</button>

          <div className="ie-grid" style={{ marginTop: 16 }}>
            {amount('discountAmount', 'تخفیف (ریال)')}
            {amount('taxRate', 'مالیات بر ارزش افزوده (٪)')}
            {amount('shippingAmount', 'هزینه حمل (ریال)')}
            <label>مبلغ کل<b style={{ fontSize: 18, color: '#000' }}>{t.total.toLocaleString('en-US')} ریال</b></label>
          </div>

          <h3>جدول پرداخت</h3>
          {c.installments.map((p: any) => (
            <div key={p.key} className="ie-pay">
              <input aria-label="عنوان قسط" placeholder="عنوان" value={p.title ?? ''} onChange={(e) => changeRow('installments', p.key, { title: e.target.value })} />
              <Amount aria-label="مبلغ قسط" placeholder="مبلغ" value={p.amount ?? null} onChange={(v) => changeRow('installments', p.key, { amount: v })} />
              <JalaliInput label="سررسید" value={p.dueDate} onChange={(v) => changeRow('installments', p.key, { dueDate: v })} />
              <select aria-label="روش" value={p.method ?? 'cheque'} onChange={(e) => changeRow('installments', p.key, { method: e.target.value })}>
                <option value="cash">نقدی</option><option value="pos">کارت‌خوان</option><option value="card_transfer">کارت به کارت</option><option value="bank_transfer">حواله بانکی</option><option value="cheque">چک صیادی</option><option value="other">سایر</option>
              </select>
              <input aria-label="شناسه صیادی" placeholder="شناسه صیادی" dir="ltr" value={p.sayadId ?? ''} onChange={(e) => changeRow('installments', p.key, { sayadId: e.target.value })} />
              <label className="ie-check"><input type="checkbox" checked={Boolean(p.paid)} onChange={(e) => changeRow('installments', p.key, { paid: e.target.checked })} />تسویه شده</label>
              <button type="button" className="ie-remove" aria-label="حذف قسط" onClick={() => removeRow('installments', p.key)}>×</button>
            </div>
          ))}
          <div className="ie-clause-head" style={{ flexWrap: 'wrap', marginBottom: 20 }}>
            <button type="button" className="ie-add" onClick={() => addRow('installments', { title: '', amount: null, method: 'cheque' })}>+ قسط</button>
            <button type="button" className="ie-add" onClick={() => split([['پیش‌پرداخت', 50], ['هنگام تحویل', 50]])}>۵۰ / ۵۰</button>
            <button type="button" className="ie-add" onClick={() => split([['پیش‌پرداخت', 50], ['هنگام ارسال', 40], ['پس از نصب', 10]])}>۵۰ / ۴۰ / ۱۰</button>
            {c.installments.length > 0 && t.scheduled !== t.total && (
              <small style={{ color: '#b91c1c' }}>اختلاف با مبلغ کل: {(t.total - t.scheduled).toLocaleString('en-US')} ریال</small>
            )}
          </div>

          <h3>شرایط</h3>
          <div className="ie-grid">
            {amount('deliveryDays', 'مدت اجرا (روز کاری)')}
            <label>مدت گارانتی{input('warrantyPeriod', '۱۲ ماه')}</label>
            {amount('delayPenalty', 'وجه التزام هر روز تأخیر (ریال)')}
            {amount('penaltyCap', 'سقف وجه التزام (٪)')}
            <label>نوع تضمین{input('guaranteeType', 'مثلاً چک یا سفته')}</label>
            {amount('guaranteeAmount', 'مبلغ تضمین (ریال)')}
            <label>داور (اختیاری){input('arbitrator', 'نام داور')}</label>
            <label>تعهدات اضافه {them}{input('customerObligations', '')}</label>
          </div>

          <h3>بندهای قرارداد</h3>
          {c.clauses.map((clause: any, i: number) => (
            <div key={clause.key} className="ie-clause">
              <div className="ie-clause-head">
                <b>ماده {(i + 1).toLocaleString('fa-IR')}</b>
                <input aria-label="عنوان ماده" value={clause.title ?? ''} onChange={(e) => changeRow('clauses', clause.key, { title: e.target.value })} />
                {arrows('clauses', i, clause.key)}
              </div>
              <ClauseEditor value={clause.body} onChange={(body) => changeRow('clauses', clause.key, { body })} />
              {plainText(clause.body).includes('{') && (
                <details><summary>متن نهایی</summary><div className="ie-preview">{fillClause(plainText(clause.body), c)}</div></details>
              )}
            </div>
          ))}
          <button type="button" className="ie-add" onClick={() => { clausesEdited.current = true; addRow('clauses', { title: '', body: '' }) }}>+ افزودن ماده</button>

          <h3 style={{ marginTop: 24 }}>توضیحات و شرایط خاص</h3>
          <textarea aria-label="توضیحات" rows={4} value={c.contractTerms ?? ''} onChange={(e) => change({ contractTerms: e.target.value })} />

          <section className="ie-between" style={{ marginTop: 24 }}>
            <SignatureBox label={`امضا و مهر ${us}`} api={api} value={c.sellerSignature} onChange={(v) => change({ sellerSignature: v })} />
            <SignatureBox label={`امضای ${them}`} api={api} value={c.customerSignature} onChange={(v) => change({ customerSignature: v })} />
          </section>
          <div className="ie-grid">
            <label>شاهد اول{input('witness1', 'نام و کد ملی')}</label>
            <label>شاهد دوم{input('witness2', 'نام و کد ملی')}</label>
          </div>
          <footer className="ie-foot">
            <img src={LOGO_DARK} alt="Atlas Door" />
            <div>
              <b>{COMPANY.address}</b>
              <span dir="ltr">{COMPANY.website} &nbsp; {COMPANY.phones}</span>
            </div>
          </footer>
        </div>
      </div>
      <div className="ie-mobile-actions">{buttons}</div>
    </div>
  )
}
