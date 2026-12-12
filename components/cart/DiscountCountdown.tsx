
'use client'

import { useEffect, useRef, useState } from 'react'
import { FaRegClock } from 'react-icons/fa'

interface Props {
  endDate?: string | null
  onExpire?: () => void
}

interface RemainingTime {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function getRemainingTime(endDate: string): RemainingTime | null {
  const endTime = new Date(endDate).getTime()

  // تاریخ نامعتبر
  if (!Number.isFinite(endTime)) {
    return null
  }

  const difference = endTime - Date.now()

  // زمان تخفیف به پایان رسیده
  if (difference <= 0) {
    return null
  }

  const days = Math.floor(difference / 86400000)
  const hours = Math.floor((difference % 86400000) / 3600000)
  const minutes = Math.floor((difference % 3600000) / 60000)
  const seconds = Math.floor((difference % 60000) / 1000)

  return {
    days,
    hours,
    minutes,
    seconds,
  }
}

export default function DiscountCountdown({
  endDate,
  onExpire,
}: Props) {
  const [remaining, setRemaining] = useState<RemainingTime | null>(null)

  // جلوگیری از اجرای چندباره callback
  const expiredRef = useRef(false)

  // نگهداری آخرین callback بدون ریست شدن interval
  const onExpireRef = useRef(onExpire)

  useEffect(() => {
    onExpireRef.current = onExpire
  }, [onExpire])

  useEffect(() => {
    expiredRef.current = false

    if (!endDate) {
      setRemaining(null)
      return
    }

    const endTime = new Date(endDate).getTime()

    // تاریخ نامعتبر نباید باعث اجرای onExpire شود
    if (!Number.isFinite(endTime)) {
      setRemaining(null)
      return
    }

    const update = () => {
      const result = getRemainingTime(endDate)

      if (result) {
        setRemaining(result)
        return
      }

      setRemaining(null)

      if (!expiredRef.current) {
        expiredRef.current = true
        onExpireRef.current?.()
      }
    }

    // اجرای اولیه بدون انتظار یک ثانیه
    update()

    const interval = setInterval(update, 1000)

    return () => {
      clearInterval(interval)
    }
  }, [endDate])

  if (!remaining) return null

  const timeItems = [
    { label: 'روز', value: remaining.days },
    { label: 'ساعت', value: remaining.hours },
    { label: 'دقیقه', value: remaining.minutes },
    { label: 'ثانیه', value: remaining.seconds },
  ]

  return (
    <div className="mt-3 rounded-xl bg-orange-50 dark:bg-orange-950/30 p-3">

      <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400 text-xs mb-2">
        <FaRegClock />
        <span>زمان باقی‌مانده تخفیف</span>
      </div>

      <div
        dir="ltr"
        className="flex justify-start gap-2 text-center"
      >
        {timeItems.map((item) => (
          <div
            key={item.label}
            className="min-w-12 rounded-lg bg-white dark:bg-neutral-900 px-2 py-2"
          >
            <p className="font-bold text-sm tabular-nums">
              {item.value.toLocaleString('fa-IR')}
            </p>

            <p className="text-[10px] text-neutral-500">
              {item.label}
            </p>
          </div>
        ))}
      </div>

    </div>
  )
}

