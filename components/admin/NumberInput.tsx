'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useField } from '@payloadcms/ui'

type Props = {
  path: string
  suffix?: string
  readOnly?: boolean
  field?: {
    label?: unknown
    required?: boolean
    admin?: { readOnly?: boolean }
  }
}

// ارقام فارسی و عربی هم پذیرفته می‌شوند
const clean = (input: string) =>
  input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫/]/g, '.')
    .replace(/[^0-9.]/g, '')

// 1500000.5 ← 1,500,000.5
export const formatNumber = (input: string) => {
  const [whole, ...rest] = clean(input).split('.')
  if (!whole && !rest.length) return ''
  const grouped = (whole.replace(/^0+(?=\d)/, '') || '0').replace(
    /\B(?=(\d{3})+(?!\d))/g,
    ',',
  )
  return rest.length ? `${grouped}.${rest.join('').slice(0, 3)}` : grouped
}

export const parseNumber = (text: string) => {
  const raw = clean(text)
  return raw === '' || raw === '.' ? null : Number(raw)
}

const fromValue = (value: unknown) =>
  value === null || value === undefined || value === ''
    ? ''
    : formatNumber(String(Math.round(Number(value) * 1000) / 1000))

export const NumberInput: React.FC<Props> = (props) => {
  const { path, field, suffix } = props
  const { value, setValue, showError, errorMessage, disabled } =
    useField<number | null>({ path })

  const [text, setText] = useState(() => fromValue(value))
  const inputRef = useRef<HTMLInputElement>(null)
  const caretRef = useRef<number | null>(null)
  const locked = props.readOnly || field?.admin?.readOnly || disabled
  const id = `field-${path.replace(/\./g, '__')}`

  // هماهنگی با تغییرهایی که از بیرون می‌آیند (مثلاً بعد از ذخیره)
  useEffect(() => {
    setText((current) =>
      parseNumber(current) === (value ?? null) ? current : fromValue(value),
    )
  }, [value])

  // مکان‌نما بعد از اضافه‌شدن ویرگول سر جایش بماند
  useLayoutEffect(() => {
    if (caretRef.current === null) return
    let seen = 0
    let position = 0
    while (position < text.length && seen < caretRef.current) {
      if (text[position] !== ',') seen += 1
      position += 1
    }
    inputRef.current?.setSelectionRange(position, position)
    caretRef.current = null
  }, [text])

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { value: typed, selectionStart } = event.target
    caretRef.current = clean(typed.slice(0, selectionStart ?? typed.length)).length
    const next = formatNumber(typed)
    setText(next)
    setValue(parseNumber(next))
  }

  return (
    <div className="field-type number" style={{ marginBottom: 20 }}>
      <label className="field-label" htmlFor={id}>
        {typeof field?.label === 'string' ? field.label : path}
        {field?.required && <span style={{ color: '#dc2626' }}> *</span>}
      </label>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="decimal"
          dir="ltr"
          value={text}
          readOnly={locked}
          onChange={handleChange}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 6,
            border: `1px solid ${showError ? '#dc2626' : 'var(--theme-elevation-150)'}`,
            background: locked ? 'var(--theme-elevation-100)' : 'var(--theme-input-bg)',
            color: 'var(--theme-elevation-800)',
          }}
        />
        {suffix && <span style={{ fontSize: 13 }}>{suffix}</span>}
      </div>

      {showError && (
        <p style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>{errorMessage}</p>
      )}
    </div>
  )
}
