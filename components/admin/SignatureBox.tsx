'use client'

import React, { useEffect, useRef, useState } from 'react'

type Props = {
  label: string
  api: string
  value: any
  onChange: (value: any) => void
}

/** کادر مهر و امضا روی خود فاکتور: آپلود تصویر یا رسم با دست */
export function SignatureBox({ label, api, value, onChange }: Props) {
  const [drawing, setDrawing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [url, setUrl] = useState<string | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const active = useRef(false)

  useEffect(() => {
    if (!value) return setUrl(null)
    if (typeof value === 'object') return setUrl(value.url ?? null)
    fetch(`${api}/media/${value}?depth=0`, { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((media) => setUrl(media.url ?? null))
      .catch(() => setUrl(null))
  }, [api, value])

  const upload = async (file: Blob, name: string) => {
    setBusy(true)
    setError('')
    try {
      const form = new FormData()
      form.append('file', file, name)
      form.append('_payload', JSON.stringify({ alt: label, caption: label }))
      const response = await fetch(`${api}/media`, {
        method: 'POST',
        credentials: 'same-origin',
        body: form,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.errors?.[0]?.message)
      onChange(result.doc ?? result)
      setDrawing(false)
    } catch (e) {
      setError((e instanceof Error && e.message) || 'آپلود انجام نشد.')
    } finally {
      setBusy(false)
    }
  }

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const el = event.currentTarget
    const box = el.getBoundingClientRect()
    return [
      (event.clientX - box.left) * (el.width / box.width),
      (event.clientY - box.top) * (el.height / box.height),
    ] as const
  }

  return (
    <div className="ie-sign">
      <b>{label}</b>
      {url && !drawing && <img src={url} alt={label} />}

      {drawing && (
        <canvas
          ref={canvas}
          width={440}
          height={200}
          onPointerDown={(e) => {
            const context = e.currentTarget.getContext('2d')!
            e.currentTarget.setPointerCapture(e.pointerId)
            active.current = true
            context.lineWidth = 4
            context.lineCap = 'round'
            context.lineJoin = 'round'
            context.strokeStyle = '#111827'
            context.beginPath()
            context.moveTo(...point(e))
          }}
          onPointerMove={(e) => {
            if (!active.current) return
            const context = e.currentTarget.getContext('2d')!
            context.lineTo(...point(e))
            context.stroke()
          }}
          onPointerUp={() => (active.current = false)}
        />
      )}

      <div className="ie-sign-actions">
        {drawing ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                canvas.current?.toBlob(
                  (b) => b && upload(b, `signature-${Date.now()}.png`),
                  'image/png',
                )
              }
            >
              ثبت امضا
            </button>
            <button type="button" onClick={() => setDrawing(false)}>
              انصراف
            </button>
          </>
        ) : (
          <>
            <label className="ie-file">
              {busy ? 'در حال آپلود…' : 'آپلود'}
              <input
                type="file"
                accept="image/png,image/jpeg"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void upload(file, file.name)
                  e.target.value = ''
                }}
              />
            </label>
            <button type="button" onClick={() => setDrawing(true)}>
              رسم
            </button>
            {value && (
              <button type="button" onClick={() => onChange(null)}>
                حذف
              </button>
            )}
          </>
        )}
      </div>
      {error && <small>{error}</small>}
    </div>
  )
}
