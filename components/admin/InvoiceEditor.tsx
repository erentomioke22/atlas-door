'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useConfig, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import moment from 'moment-jalaali'
import { LOGO_DARK } from '@/lib/invoice-logo'
import { getInvoiceTitle } from '@/lib/invoice-labels'
import { formatNumber, parseNumber } from './NumberInput'
import { editorCSS } from './invoice-editor.css'
import { SignatureBox } from './SignatureBox'

const TYPES = [
  'sale',
  'proforma',
  'purchase',
  'purchase_return',
  'sale_return',
  'scrap',
  'consignment',
]
const UNITS = ['عدد', 'متر مربع', 'متر طول', 'کیلوگرم', 'دستگاه', 'سرویس']
const METHODS = [
  ['cash', 'نقدی'],
  ['card_transfer', 'کارت به کارت'],
  ['pos', 'کارت‌خوان'],
  ['bank_transfer', 'حواله بانکی'],
  ['cheque', 'چک'],
  ['other', 'سایر'],
]
const TEXT_KEYS = [
  'customerName',
  'companyName',
  'customerPhone',
  'nationalId',
  'economicCode',
  'postalCode',
  'customerAddress',
  'notes',
  'bankName',
  'accountOwner',
  'cardNumber',
  'shebaNumber',
  'accountNumber',
] as const

type Row = Record<string, any> & { key: string }
type Invoice = Record<string, any> & { items: Row[]; payments: Row[] }

const newKey = () => Math.random().toString(36).slice(2)
// تاریخ امروز به وقت محلی، با همان قالبی که فیلدهای تاریخ ذخیره می‌کنند
const today = () => `${moment().format('YYYY-MM-DD')}T00:00:00.000Z`

const newItem = (): Row => ({
  key: newKey(),
  description: '',
  notes: '',
  quantity: 1,
  unit: 'عدد',
  unitPrice: null,
})
const newPayment = (): Row => ({
  key: newKey(),
  type: 'payment',
  amount: null,
  paymentDate: today(),
  method: 'card_transfer',
  trackingNumber: '',
  description: '',
})

const emptyInvoice = (): Invoice => ({
  type: 'sale',
  documentStatus: 'issued',
  date: today(),
  dueDate: null,
  expiryDate: null,
  items: [newItem()],
  payments: [],
  discountEnabled: false,
  discountAmount: 0,
  taxEnabled: false,
  taxRate: 0,
  shippingEnabled: false,
  shippingAmount: 0,
  showBankInfo: true,
  showSignatures: true,
  enablePublicLink: true,
  sellerSignature: null,
  customerSignature: null,
  contract: null,
})

const fromDoc = (doc: any): Invoice => ({
  ...emptyInvoice(),
  ...doc,
  items: (doc.items ?? []).map((i: any) => ({ ...i, key: i.id ?? newKey() })),
  payments: (doc.payments ?? []).map((p: any) => ({ ...p, key: p.id ?? newKey() })),
  contract: doc.contract && typeof doc.contract === 'object' ? doc.contract.id : doc.contract,
})

const idOf = (value: any) => (value && typeof value === 'object' ? value.id : (value ?? null))

const toBody = (invoice: Invoice) => {
  const body: Record<string, any> = {}
  for (const key of [
    'type',
    'documentStatus',
    'date',
    'dueDate',
    'expiryDate',
    'contract',
    'discountEnabled',
    'discountAmount',
    'taxEnabled',
    'taxRate',
    'shippingEnabled',
    'shippingAmount',
    'showBankInfo',
    'showSignatures',
    'enablePublicLink',
    ...TEXT_KEYS,
  ])
    body[key] = invoice[key] ?? null

  body.sellerSignature = idOf(invoice.sellerSignature)
  body.customerSignature = idOf(invoice.customerSignature)
  body.items = invoice.items.map(({ key, ...item }) => ({
    ...item,
    description: item.description.trim(),
  }))
  body.payments = invoice.payments.map(({ key, ...payment }) => payment)
  return body
}

const validate = (invoice: Invoice) => {
  const errors: string[] = []
  if (!invoice.date) errors.push('تاریخ صدور را وارد کنید.')
  if (!invoice.customerName?.trim()) errors.push('نام طرف حساب را وارد کنید.')
  if (!invoice.items.length) errors.push('حداقل یک قلم وارد کنید.')
  invoice.items.forEach((item, i) => {
    if (!item.description?.trim() || !(item.quantity > 0) || item.unitPrice == null) {
      errors.push(`ردیف ${(i + 1).toLocaleString('fa-IR')}: شرح، مقدار و قیمت واحد لازم است.`)
    }
  })
  invoice.payments.forEach((p, i) => {
    if (!(p.amount > 0) || !p.paymentDate) {
      errors.push(`تراکنش ${(i + 1).toLocaleString('fa-IR')}: مبلغ و تاریخ لازم است.`)
    }
  })
  return errors
}

const totalsOf = (invoice: Invoice) => {
  const n = (v: unknown) => Math.max(0, Number(v) || 0)
  const subtotal = Math.round(invoice.items.reduce((s, i) => s + n(i.quantity) * n(i.unitPrice), 0))
  const discount = invoice.discountEnabled ? Math.min(subtotal, n(invoice.discountAmount)) : 0
  const tax = invoice.taxEnabled
    ? Math.round(((subtotal - discount) * Math.min(100, n(invoice.taxRate))) / 100)
    : 0
  const shipping = invoice.shippingEnabled ? n(invoice.shippingAmount) : 0
  const total = subtotal - discount + tax + shipping
  const paid = invoice.payments.reduce(
    (s, p) => s + (p.type === 'refund' ? -1 : 1) * n(p.amount),
    0,
  )
  const remaining = invoice.documentStatus === 'cancelled' ? 0 : Math.max(0, total - paid)
  return { subtotal, discount, tax, total, paid, remaining }
}

const money = (value: number) => `${value.toLocaleString('en-US')} ریال`

/* ───── ورودی عدد با جداکننده هزارگان ───── */
export function Amount({
  value,
  onChange,
  ...props
}: {
  value: number | null
  onChange: (value: number | null) => void
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const show = (v: number | null) => (v == null ? '' : formatNumber(String(v)))
  const [text, setText] = useState(() => show(value))
  const ref = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)

  useEffect(() => {
    setText((current) => (parseNumber(current) === (value ?? null) ? current : show(value)))
  }, [value])

  useLayoutEffect(() => {
    if (caret.current === null) return
    let position = 0
    for (let seen = 0; position < text.length && seen < caret.current; position++) {
      if (text[position] !== ',') seen++
    }
    ref.current?.setSelectionRange(position, position)
    caret.current = null
  }, [text])

  return (
    <input
      {...props}
      ref={ref}
      dir="ltr"
      inputMode="decimal"
      value={text}
      onChange={(event) => {
        const typed = event.target.value
        const before = typed.slice(0, event.target.selectionStart ?? typed.length)
        caret.current = formatNumber(before).replace(/,/g, '').length
        const next = formatNumber(typed)
        setText(next)
        onChange(parseNumber(next))
      }}
    />
  )
}

/* ───── ورودی تاریخ شمسی ───── */
export function JalaliInput({
  value,
  onChange,
  disabled,
  label,
}: {
  value?: string | null
  onChange: (value: string | null) => void
  disabled?: boolean
  label: string
}) {
  const show = (v?: string | null) => (v ? moment.utc(v).format('jYYYY/jMM/jDD') : '')
  const parse = (input: string) => {
    const latin = input
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .trim()
    if (!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(latin)) return null
    const date = moment(latin, 'jYYYY/jM/jD')
    return date.isValid() ? `${date.format('YYYY-MM-DD')}T00:00:00.000Z` : null
  }

  const [text, setText] = useState(() => show(value))
  const [invalid, setInvalid] = useState(false)
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current && !invalid) setText(show(value))
  }, [value, invalid])

  return (
    <input
      aria-label={label}
      className={invalid ? 'ie-invalid' : ''}
      dir="ltr"
      placeholder="سال/ماه/روز"
      disabled={disabled}
      value={text}
      onFocus={() => (focused.current = true)}
      onChange={(event) => {
        setText(event.target.value)
        setInvalid(false)
        const parsed = parse(event.target.value)
        if (parsed || !event.target.value.trim()) onChange(parsed)
      }}
      onBlur={() => {
        focused.current = false
        if (text.trim() && !parse(text)) {
          setInvalid(true)
          onChange(null)
        }
      }}
    />
  )
}

export const InvoiceEditor = () => {
  const { id: documentId } = useDocumentInfo()
  const { config } = useConfig()
  const api = config.routes.api
  const router = useRouter()
  // شناسه سندی که الان در فرم است
  const loaded = useRef<string | number | undefined>(undefined)

  const [id, setId] = useState<string | number | undefined>(documentId)
  const [invoice, setInvoice] = useState<Invoice>(emptyInvoice)
  const [dirty, setDirty] = useState(false)
  const [loading, setLoading] = useState(Boolean(documentId))
  const [loadFailed, setLoadFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [contracts, setContracts] = useState<any[]>([])
  const lastRow = useRef<HTMLInputElement>(null)
  const focusNewRow = useRef(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const [wrapper, setWrapper] = useState<HTMLDivElement | null>(null)
  const [zoom, setZoom] = useState(1)

  // تبلت و لپ‌تاپ کوچک: کل برگه کوچک می‌شود. موبایل: چیدمان عمودی (در CSS)
  useEffect(() => {
    if (!wrapper) return
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width
      setZoom(width > 640 ? Math.min(1, width / 794) : 1)
    })
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [wrapper])

  useEffect(() => {
    if (documentId && String(documentId) === String(loaded.current)) return

    // رفتن از یک فاکتور به فاکتور دیگر یا فاکتور جدید: فرم از نو پر می‌شود
    loaded.current = documentId
    setId(documentId)
    setDirty(false)
    setErrors([])
    setMessage('')
    setLoadFailed(false)
    setLoading(Boolean(documentId))
    if (!documentId) return setInvoice(emptyInvoice())

    fetch(`${api}/invoices/${documentId}?depth=1`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((doc) => setInvoice(fromDoc(doc)))
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false))
  }, [api, documentId])

  useEffect(() => {
    fetch(`${api}/contracts?limit=100&depth=0`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : { docs: [] }))
      .then((r) => setContracts(r.docs ?? []))
      .catch(() => {})
  }, [api])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  useEffect(() => {
    if (!focusNewRow.current) return
    focusNewRow.current = false
    lastRow.current?.focus()
  }, [invoice.items.length])

  const change = (patch: Record<string, any> | ((prev: Invoice) => Record<string, any>)) => {
    setInvoice(
      (prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }) as Invoice,
    )
    setDirty(true)
    setMessage('')
  }
  const changeRow = (list: 'items' | 'payments', key: string, patch: object) =>
    change((prev) => ({
      [list]: prev[list].map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }))
  const removeRow = (list: 'items' | 'payments', key: string) =>
    change((prev) => ({ [list]: prev[list].filter((row) => row.key !== key) }))
  // جابه‌جایی ردیف
  const moveItem = (from: string, to: number) =>
    change((prev) => {
      const items = [...prev.items]
      const index = items.findIndex((item) => item.key === from)
      if (index < 0 || to < 0 || to >= items.length || index === to) return {}
      items.splice(to, 0, ...items.splice(index, 1))
      return { items }
    })

  // کشیدن با ماوس یا انگشت؛ رویدادها روی window می‌مانند چون ردیف جابه‌جا می‌شود
  const startDrag = (key: string) => (event: React.PointerEvent) => {
    event.preventDefault()
    setDragging(key)
    let x = event.clientX
    let y = event.clientY
    let frame = 0

    const reorder = () => {
      const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('tr[data-key]')
      if (!row || row.dataset.key === key) return
      const rows = [...row.parentElement!.querySelectorAll<HTMLElement>('tr[data-key]')]
      const from = rows.findIndex((r) => r.dataset.key === key)
      const to = rows.indexOf(row)
      const box = row.getBoundingClientRect()
      const middle = box.top + box.height / 2
      // فقط بعد از رد شدن از وسط ردیف مقصد، تا ردیف‌ها نلرزند
      if (to > from ? y > middle : y < middle) moveItem(key, to)
    }
    // نزدیک لبه صفحه، تا وقتی انگشت آنجاست صفحه اسکرول می‌شود
    const tick = () => {
      if (y < 100) window.scrollBy(0, -8)
      else if (y > window.innerHeight - 110) window.scrollBy(0, 8)
      reorder()
      frame = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      setDragging(null)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
    }
    frame = requestAnimationFrame(tick)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
  }

  const addItem = () => {
    focusNewRow.current = true
    change((prev) => ({ items: [...prev.items, newItem()] }))
  }

  const save = async (): Promise<string | number | null> => {
    const problems = validate(invoice)
    setErrors(problems)
    setMessage('')
    if (problems.length) return null

    setBusy(true)
    try {
      const response = await fetch(`${api}/invoices${id ? `/${id}` : ''}?depth=1`, {
        method: id ? 'PATCH' : 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toBody(invoice)),
      })
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        const first = result.errors?.[0]
        const fields =
          first?.data?.errors?.map((e: any) => `${e.label || e.path}: ${e.message}`) ?? []
        setErrors([first?.message || result.error || 'ذخیره انجام نشد.', ...fields])
        return null
      }

      const doc = result.doc ?? result
      setInvoice((prev) => ({ ...prev, ...fromDoc({ ...toBody(prev), ...doc }) }))
      setId(doc.id)
      setDirty(false)
      setMessage('فاکتور ذخیره شد.')
      if (!id) {
        loaded.current = doc.id
        router.replace(`${config.routes.admin}/collections/invoices/${doc.id}` as any)
      }
      return doc.id
    } catch {
      setErrors(['ارتباط با سرور برقرار نشد.'])
      return null
    } finally {
      setBusy(false)
    }
  }

  // اگر تغییر ذخیره‌نشده باشد، اول ذخیره و بعد دانلود می‌کند
  const download = async () => {
    const target = !id || dirty ? await save() : id
    if (!target) return
    setBusy(true)
    try {
      const response = await fetch(`${api}/invoices/${target}/pdf`, { credentials: 'same-origin' })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error)
      }
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download =
        response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ??
        'invoice.pdf'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      setErrors([(e instanceof Error && e.message) || 'دانلود انجام نشد.'])
    } finally {
      setBusy(false)
    }
  }

  if (loading)
    return (
      <p style={{ padding: 40 }} dir="rtl">
        در حال بارگذاری فاکتور…
      </p>
    )
  if (loadFailed)
    return (
      <p style={{ padding: 40 }} dir="rtl">
        فاکتور بارگذاری نشد. صفحه را دوباره باز کنید.
      </p>
    )

  const t = totalsOf(invoice)
  const isPurchase = invoice.type === 'purchase' || invoice.type === 'purchase_return'
  const [first, ...rest] =
    invoice.type === 'proforma' ? ['پیش', 'فاکتور'] : getInvoiceTitle(invoice.type).split(' ')
  const number = invoice.invoiceNumber?.match(/\d+$/)?.[0]

  const text = (key: (typeof TEXT_KEYS)[number], placeholder: string, ltr = false) => (
    <input
      aria-label={placeholder}
      placeholder={placeholder}
      dir={ltr ? 'ltr' : undefined}
      style={ltr ? { textAlign: 'right' } : undefined}
      value={invoice[key] ?? ''}
      onChange={(e) => change({ [key]: e.target.value })}
    />
  )
  const check = (key: string, label: string) => (
    <label className="ie-check">
      <input
        type="checkbox"
        checked={Boolean(invoice[key])}
        onChange={(e) => change({ [key]: e.target.checked })}
      />
      {label}
    </label>
  )
  const optional = (flag: string, field: string, label: string, computed?: number) => (
    <div className="ie-line">
      {check(flag, label)}
      {invoice[flag] && (
        <span className="ie-inline">
          <Amount
            aria-label={label}
            className="ie-small"
            value={invoice[field]}
            onChange={(v) => change({ [field]: v ?? 0 })}
          />
          {field === 'taxRate' ? '٪' : 'ریال'}
          {computed !== undefined && <b>{money(computed)}</b>}
        </span>
      )}
    </div>
  )

  return (
    <div className="ie" dir="rtl">
      <style>{editorCSS}</style>

      <div className="ie-bar">
        <button type="button" className="ie-primary" onClick={() => void save()} disabled={busy}>
          {busy ? 'در حال ذخیره…' : 'ذخیره'}
        </button>
        <button type="button" onClick={() => void download()} disabled={busy}>
          {!id || dirty ? 'ذخیره و دانلود PDF' : 'دانلود PDF'}
        </button>
        <span className="ie-status">{message || (dirty ? 'تغییرات ذخیره نشده‌اند' : '')}</span>

        {id && (
          <label>
            وضعیت{' '}
            <select
              value={invoice.documentStatus}
              onChange={(e) => change({ documentStatus: e.target.value })}
            >
              <option value="issued">صادر شده</option>
              <option value="cancelled">لغو شده</option>
            </select>
          </label>
        )}
        {contracts.length > 0 && (
          <label>
            قرارداد{' '}
            <select
              value={invoice.contract ?? ''}
              onChange={(e) => change({ contract: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">—</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {[c.contractNumber || c.id, c.partyName].filter(Boolean).join(' - ')}
                </option>
              ))}
            </select>
          </label>
        )}
        {check('showBankInfo', 'حساب بانکی')}
        {check('showSignatures', 'مهر و امضا')}
        {check('enablePublicLink', 'دانلود با QR')}
      </div>

      {errors.length > 0 && (
        <ul className="ie-errors" role="alert">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}

      <div className="ie-scroll" ref={setWrapper}>
        <div className="ie-paper" style={{ zoom }}>
          <header className="ie-between">
            <img src={LOGO_DARK} alt="Atlas Door" className="ie-logo" />
            <div className="ie-title">
              {rest.length > 0 && <span>{first}</span>}
              <strong>{rest.length ? rest.join(' ') : first}</strong>
              <select
                aria-label="نوع سند"
                value={invoice.type}
                disabled={Boolean(id)}
                onChange={(e) => change({ type: e.target.value })}
              >
                {TYPES.map((v) => (
                  <option key={v} value={v}>
                    {getInvoiceTitle(v)}
                  </option>
                ))}
              </select>
            </div>
          </header>

          <section className="ie-between">
            <div className="ie-block">
              <h3>طرف حساب</h3>
              {text('customerName', 'نام مشتری / طرف حساب')}
              {text('customerAddress', 'آدرس')}
              {text('customerPhone', 'شماره تماس', true)}
              {text('companyName', 'نام شرکت')}
              {text('nationalId', 'کد ملی / شناسه ملی', true)}
              {text('economicCode', 'کد اقتصادی', true)}
              {text('postalCode', 'کد پستی', true)}
            </div>
            <div className="ie-block ie-meta">
              <b>
                فاکتور شماره{' '}
                {number ? Number(number).toLocaleString('fa-IR', { useGrouping: false }) : '—'}
              </b>
              <label>
                تاریخ{' '}
                <JalaliInput
                  label="تاریخ صدور"
                  value={invoice.date}
                  disabled={Boolean(id)}
                  onChange={(v) => change({ date: v })}
                />
              </label>
              <label>
                سررسید{' '}
                <JalaliInput
                  label="سررسید"
                  value={invoice.dueDate}
                  onChange={(v) => change({ dueDate: v })}
                />
              </label>
              {invoice.type === 'proforma' && (
                <label>
                  اعتبار تا{' '}
                  <JalaliInput
                    label="تاریخ انقضا"
                    value={invoice.expiryDate}
                    onChange={(v) => change({ expiryDate: v })}
                  />
                </label>
              )}
            </div>
          </section>

          <table className="ie-table">
            <thead>
              <tr>
                <th style={{ width: '10%' }}>ردیف</th>
                <th>شرح کالا / خدمات</th>
                <th style={{ width: '10%' }}>مقدار</th>
                <th style={{ width: '13%' }}>واحد</th>
                <th style={{ width: '17%' }}>قیمت واحد</th>
                <th style={{ width: '17%' }}>جمع</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr
                  key={item.key}
                  data-key={item.key}
                  className={dragging === item.key ? 'ie-dragging' : ''}
                >
                  <td className="ie-index">
                    <button
                      type="button"
                      className="ie-handle"
                      aria-label={`جابه‌جایی ردیف ${index + 1} (با کشیدن یا کلیدهای بالا و پایین)`}
                      onPointerDown={startDrag(item.key)}
                      onKeyDown={(e) => {
                        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                        e.preventDefault()
                        const button = e.currentTarget
                        moveItem(item.key, index + (e.key === 'ArrowUp' ? -1 : 1))
                        requestAnimationFrame(() => button.focus())
                      }}
                    >
                      ⠿
                    </button>
                    {(index + 1).toLocaleString('fa-IR')}
                    <button
                      type="button"
                      className="ie-remove"
                      aria-label="حذف ردیف"
                      onClick={() => removeRow('items', item.key)}
                    >
                      ×
                    </button>
                  </td>
                  <td className="ie-desc">
                    <input
                      ref={index === invoice.items.length - 1 ? lastRow : undefined}
                      aria-label="شرح"
                      placeholder="نام کالا"
                      value={item.description}
                      onChange={(e) =>
                        changeRow('items', item.key, { description: e.target.value })
                      }
                    />
                    <input
                      aria-label="توضیحات کالا"
                      className="ie-note"
                      placeholder="توضیحات"
                      value={item.notes ?? ''}
                      onChange={(e) => changeRow('items', item.key, { notes: e.target.value })}
                    />
                  </td>
                  <td data-label="مقدار">
                    <Amount
                      aria-label="مقدار"
                      value={item.quantity}
                      onChange={(v) => changeRow('items', item.key, { quantity: v })}
                    />
                  </td>
                  <td data-label="واحد">
                    <select
                      aria-label="واحد"
                      value={item.unit ?? ''}
                      onChange={(e) =>
                        changeRow('items', item.key, { unit: e.target.value || null })
                      }
                    >
                      <option value="">—</option>
                      {UNITS.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </td>
                  <td data-label="قیمت واحد">
                    <Amount
                      aria-label="قیمت واحد"
                      placeholder="0"
                      value={item.unitPrice}
                      onChange={(v) => changeRow('items', item.key, { unitPrice: v })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addItem()
                      }}
                    />
                  </td>
                  <td data-label="جمع" className="ie-row-total">
                    {Math.round((item.quantity || 0) * (item.unitPrice || 0)).toLocaleString(
                      'en-US',
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="ie-add" onClick={addItem}>
            + افزودن ردیف
          </button>

          <section className="ie-summary">
            <div className="ie-totals">
              <div className="ie-line">
                <b>جمع اقلام</b>
                <span>{money(t.subtotal)}</span>
              </div>
              {optional('discountEnabled', 'discountAmount', 'تخفیف')}
              {optional('taxEnabled', 'taxRate', 'مالیات', t.tax)}
              {optional('shippingEnabled', 'shippingAmount', 'هزینه حمل')}
              <div className="ie-line ie-grand">
                <b>مبلغ کل</b>
                <b>{money(t.total)}</b>
              </div>
              {invoice.payments.length > 0 && (
                <>
                  <div className="ie-line">
                    <b>مجموع پرداختی</b>
                    <span>{money(t.paid)}</span>
                  </div>
                  <div className="ie-line">
                    <b>مانده</b>
                    <span>{money(t.remaining)}</span>
                  </div>
                </>
              )}
            </div>

            <div className="ie-payments">
              <h3>تراکنش‌ها</h3>
              {invoice.payments.map((p) => (
                <div key={p.key} className="ie-payment">
                  <select
                    aria-label="نوع تراکنش"
                    value={p.type}
                    onChange={(e) => changeRow('payments', p.key, { type: e.target.value })}
                  >
                    <option value="payment">
                      {isPurchase ? 'پرداخت به فروشنده' : 'دریافت از مشتری'}
                    </option>
                    <option value="refund">برگشت وجه</option>
                  </select>
                  <JalaliInput
                    label="تاریخ تراکنش"
                    value={p.paymentDate}
                    onChange={(v) => changeRow('payments', p.key, { paymentDate: v })}
                  />
                  <select
                    aria-label="روش پرداخت"
                    value={p.method ?? ''}
                    onChange={(e) =>
                      changeRow('payments', p.key, { method: e.target.value || null })
                    }
                  >
                    <option value="">—</option>
                    {METHODS.map(([v, label]) => (
                      <option key={v} value={v}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <Amount
                    aria-label="مبلغ تراکنش"
                    placeholder="مبلغ (ریال)"
                    value={p.amount}
                    onChange={(v) => changeRow('payments', p.key, { amount: v })}
                  />
                  <input
                    aria-label="شماره پیگیری"
                    placeholder="شماره پیگیری"
                    value={p.trackingNumber ?? ''}
                    onChange={(e) =>
                      changeRow('payments', p.key, { trackingNumber: e.target.value })
                    }
                  />
                  <input
                    aria-label="توضیح تراکنش"
                    placeholder="توضیح"
                    value={p.description ?? ''}
                    onChange={(e) => changeRow('payments', p.key, { description: e.target.value })}
                  />
                  <button
                    type="button"
                    className="ie-remove"
                    aria-label="حذف تراکنش"
                    onClick={() => removeRow('payments', p.key)}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="ie-add"
                onClick={() => change((prev) => ({ payments: [...prev.payments, newPayment()] }))}
              >
                + افزودن تراکنش
              </button>
            </div>
          </section>

          <section className="ie-between">
            <div className="ie-block">
              {invoice.showBankInfo && (
                <>
                  <h3>اطلاعات پرداخت</h3>
                  {text('bankName', 'نام بانک')}
                  {text('accountOwner', 'صاحب حساب')}
                  {text('cardNumber', 'شماره کارت', true)}
                  {text('accountNumber', 'شماره حساب', true)}
                  {text('shebaNumber', 'شماره شبا', true)}
                </>
              )}
            </div>
            <div className="ie-block">
              <h3>شرایط و توضیحات</h3>
              <textarea
                aria-label="شرایط و توضیحات"
                rows={5}
                value={invoice.notes ?? ''}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </div>
          </section>

          {invoice.showSignatures && (
            <section className="ie-between">
              <SignatureBox
                label="امضا یا مهر فروشنده"
                api={api}
                value={invoice.sellerSignature}
                onChange={(v) => change({ sellerSignature: v })}
              />
              <SignatureBox
                label="امضا یا مهر خریدار"
                api={api}
                value={invoice.customerSignature}
                onChange={(v) => change({ customerSignature: v })}
              />
            </section>
          )}

          <footer>
            <b>تهران - اتوبان آزادگان - بازار بزرگ آهن - فاز ۳ مرکزی - پلاک ۶۸۲</b>
            <span dir="ltr">atlasdoors.ir &nbsp; 0990 119 6140 - 0935 494 1488</span>
          </footer>
        </div>
      </div>

      <div className="ie-mobile-actions">
        <button type="button" className="ie-primary" onClick={() => void save()} disabled={busy}>
          {busy ? 'در حال ذخیره…' : 'ذخیره'}
        </button>
        <button type="button" onClick={() => void download()} disabled={busy}>
          {!id || dirty ? 'ذخیره و دانلود PDF' : 'دانلود PDF'}
        </button>
        <span className="ie-status">{errors[0] || message}</span>
      </div>
    </div>
  )
}
