'use client'

import React, { useEffect, useState } from 'react'
import { useField } from '@payloadcms/ui'
import moment from 'moment-jalaali'
import { toEnDigits } from '@/lib/validation'


type Props = {
  field?: {
    label?: string
    required?: boolean
  }
}

export const JalaliDateField: React.FC<Props> = ({ field }) => {
  const { value, setValue } = useField()

  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!value) {
      setInput('')
      return
    }

    const date = moment.utc(value as string)

    setInput(
      date.isValid()
        ? date.format('jYYYY/jMM/jDD')
        : '',
    )
  }, [value])

  const handleBlur = () => {
    
    if (!input.trim()) {
      setError('')
      setValue(null)
      return
    }
    const parsed = moment(toEnDigits(input.trim()), 'jYYYY/jMM/jDD', true)



    if (!parsed.isValid()) {
      setError('تاریخ واردشده معتبر نیست. نمونه: ۱۴۰۵/۰۹/۲۹')
      return
    }

    const gregorianDate = parsed.format('YYYY-MM-DD')

    setValue(`${gregorianDate}T00:00:00.000Z`)
    setError('')
  }

  return (
    <div style={{ marginBottom: 20 }}>
      <label
        style={{
          display: 'block',
          marginBottom: 8,
          fontWeight: 600,
        }}
      >
        {field?.label || 'تاریخ شمسی'}
        {field?.required && (
          <span style={{ color: '#dc2626' }}> *</span>
        )}
      </label>

      <input
        type="text"
        dir="ltr"
        value={input}
        placeholder="۱۴۰۵/۰۹/۲۹"
        onChange={(event) => setInput(event.target.value)}
        onBlur={handleBlur}
        style={{
          width: '100%',
          maxWidth: 400,
          padding: '10px 12px',
          border: `1px solid ${error ? '#dc2626' : 'var(--theme-elevation-300)'}`,
          borderRadius: 6,
          background: 'var(--theme-input-bg)',
        }}
      />

      {error && (
        <p style={{ color: '#dc2626', marginTop: 6, fontSize: 12 }}>
          {error}
        </p>
      )}

      <p style={{ fontSize: 12, marginTop: 6, color: 'var(--theme-elevation-600)' }}>
        تاریخ را به شکل سال/ماه/روز وارد کنید.
      </p>
    </div>
  )
}