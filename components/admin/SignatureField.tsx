
'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useField } from '@payloadcms/ui'

type MediaValue = {
  id?: string | number
  url?: string | null
  filename?: string | null
} | string | number | null

export const SignatureField: React.FC = () => {
  const { value, setValue } = useField<MediaValue>()

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)

  const [hasInk, setHasInk] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')
  const [imageURL, setImageURL] = useState<string | null>(null)

  // دریافت آدرس تصویر ثبت‌شده
  useEffect(() => {
    let cancelled = false

    const loadImage = async () => {
      if (value && typeof value === 'object' && value.url) {
        setImageURL(value.url)
        return
      }

      if (
        typeof value === 'string' ||
        typeof value === 'number'
      ) {
        const id = String(value)

        if (
          id.startsWith('/') ||
          id.startsWith('http://') ||
          id.startsWith('https://')
        ) {
          setImageURL(id)
          return
        }

        try {
          const response = await fetch(
            `/api/media/${encodeURIComponent(id)}?depth=0`,
            { credentials: 'same-origin' },
          )

          if (!response.ok) {
            throw new Error('دریافت تصویر ناموفق بود.')
          }

          const result = await response.json()
          const media = result.doc ?? result

          if (!cancelled) {
            setImageURL(media.url ?? null)
          }
        } catch {
          if (!cancelled) setImageURL(null)
        }

        return
      }

      setImageURL(null)
    }

    void loadImage()

    return () => {
      cancelled = true
    }
  }, [value])

  // ذخیره تصویر در کالکشن Media
  const uploadToMedia = async (file: File) => {
    setUploading(true)
    setMessage('')

    try {
      const formData = new FormData()

      formData.append('file', file)

      formData.append(
        '_payload',
        JSON.stringify({
          alt: 'مهر یا امضای فاکتور اطلس در',
          caption: 'مهر یا امضای ثبت‌شده در فاکتور',
        }),
      )

      const response = await fetch('/api/media', {
        method: 'POST',
        credentials: 'same-origin',
        body: formData,
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result?.errors?.[0]?.message ||
          result?.message ||
          'آپلود تصویر انجام نشد.',
        )
      }

      const media = result.doc ?? result

      if (media?.id == null) {
        throw new Error('شناسه فایل ذخیره‌شده دریافت نشد.')
      }

      setValue(media.id)
      setMessage('تصویر با موفقیت ذخیره شد.')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'خطا در ذخیره تصویر.',
      )
    } finally {
      setUploading(false)
    }
  }

  const getPoint = (
    event: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    const canvas = canvasRef.current
    if (!canvas) return null

    const rect = canvas.getBoundingClientRect()

    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  const startDrawing = (
    event: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (uploading) return

    const canvas = canvasRef.current
    const point = getPoint(event)

    if (!canvas || !point) return

    const context = canvas.getContext('2d')
    if (!context) return

    drawingRef.current = true

    canvas.setPointerCapture(event.pointerId)

    context.beginPath()
    context.moveTo(point.x, point.y)
    context.lineWidth = 3
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = '#111827'

    setHasInk(true)
  }

  const draw = (
    event: React.PointerEvent<HTMLCanvasElement>,
  ) => {
    if (!drawingRef.current) return

    const canvas = canvasRef.current
    const point = getPoint(event)

    if (!canvas || !point) return

    const context = canvas.getContext('2d')
    if (!context) return

    context.lineTo(point.x, point.y)
    context.stroke()
  }

  const stopDrawing = () => {
    drawingRef.current = false
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context) return

    context.clearRect(0, 0, canvas.width, canvas.height)

    setHasInk(false)
    setMessage('')
  }

  const saveDrawing = async () => {
    const canvas = canvasRef.current

    if (!canvas || !hasInk) {
      setMessage('ابتدا مهر یا امضا را رسم کنید.')
      return
    }

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          setMessage('ساخت تصویر ناموفق بود.')
          return
        }

        const file = new File(
          [blob],
          `invoice-signature-${Date.now()}.png`,
          { type: 'image/png' },
        )

        await uploadToMedia(file)
        clearCanvas()
      },
      'image/png',
    )
  }

  // حذف ارتباط تصویر از فاکتور
  const removeImage = () => {
    setValue(null)
    setImageURL(null)
    setMessage('تصویر از فاکتور حذف شد.')
  }

  return (
    <div
      style={{
        display: 'grid',
        gap: 14,
        padding: 16,
        border: '1px solid var(--theme-elevation-150)',
        borderRadius: 8,
      }}
    >
      <div>
        <strong>مهر یا امضا</strong>

        <p
          style={{
            marginTop: 5,
            fontSize: 13,
            color: 'var(--theme-elevation-600)',
          }}
        >
          تصویر مهر یا امضا را آپلود کنید یا در کادر زیر رسم کنید.
        </p>
      </div>

      <div>
        <label style={{ fontSize: 13, fontWeight: 600 }}>
          آپلود تصویر مهر یا امضا
        </label>

        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={uploading}
          style={{ display: 'block', marginTop: 8 }}
          onChange={(event) => {
            const file = event.target.files?.[0]

            if (file) {
              if (!file.type.startsWith('image/')) {
                setMessage('فقط فایل تصویری مجاز است.')
              } else {
                void uploadToMedia(file)
              }
            }

            event.target.value = ''
          }}
        />
      </div>

      <div>
        <label style={{ fontSize: 13, fontWeight: 600 }}>
          رسم دستی مهر یا امضا
        </label>

        <canvas
          ref={canvasRef}
          width={800}
          height={240}
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={stopDrawing}
          onPointerCancel={stopDrawing}
          onLostPointerCapture={stopDrawing}
          style={{
            display: 'block',
            width: '100%',
            height: 150,
            marginTop: 8,
            background: '#fff',
            border: '1px solid #d1d5db',
            borderRadius: 6,
            touchAction: 'none',
            cursor: 'crosshair',
          }}
        />

        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 10,
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={clearCanvas}
            disabled={uploading || !hasInk}
          >
            پاک کردن کادر
          </button>

          <button
            type="button"
            onClick={() => void saveDrawing()}
            disabled={uploading || !hasInk}
          >
            {uploading ? 'در حال ذخیره...' : 'ذخیره مهر یا امضا'}
          </button>
        </div>
      </div>

      {imageURL && (
        <div
          style={{
            borderTop: '1px solid var(--theme-elevation-150)',
            paddingTop: 12,
          }}
        >
          <p style={{ fontSize: 13, fontWeight: 600 }}>
            تصویر فعلی ثبت‌شده:
          </p>

          <div
            style={{
              marginTop: 8,
              padding: 10,
              background: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: 6,
              display: 'inline-block',
            }}
          >
            <img
              src={imageURL}
              alt="مهر یا امضای ثبت‌شده"
              style={{
                display: 'block',
                maxWidth: 280,
                maxHeight: 120,
                objectFit: 'contain',
              }}
            />
          </div>

          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              onClick={removeImage}
              disabled={uploading}
            >
              حذف تصویر از فاکتور
            </button>
          </div>
        </div>
      )}

      {message && (
        <p
          role="status"
          style={{
            fontSize: 13,
            color: 'var(--theme-elevation-700)',
          }}
        >
          {message}
        </p>
      )}
    </div>
  )
}
