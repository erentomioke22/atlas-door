'use client'

import { useRef, useState } from 'react'
import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
import { FaPlus, FaMinus, FaTrash } from 'react-icons/fa'
import { toast } from 'sonner'

interface Props {
  itemId: string
  quantity: number
  stocks: number
  showRemove?: boolean
  className?: string
  onRequestRemove?: () => void
}

export default function CartQuantityControls({
  itemId,
  quantity,
  stocks,
  showRemove = false,
  className = '',
  onRequestRemove,
}: Props) {
  const { incrementItem, decrementItem, removeItem, isLoading } = useCart()

  const [processing, setProcessing] = useState(false)
  const processingRef = useRef(false)

  const busy = processing || isLoading

  const execute = async (action: () => Promise<unknown>) => {
    if (processingRef.current || isLoading) return

    processingRef.current = true
    setProcessing(true)

    try {
      await action()
    } catch (error) {
      console.error('Cart operation failed:', error)
      toast.error('عملیات سبد خرید ناموفق بود')
    } finally {
      // آزاد کردن قفل برای کلیک بعدی
      processingRef.current = false
      setProcessing(false)
    }
  }

  const handleIncrement = () => {
    if (quantity >= stocks) {
      toast.error(`حداکثر موجودی ${stocks} عدد است`)
      return
    }

    void execute(() => incrementItem(itemId))
  }

  const handleDecrement = () => {
    void execute(() => decrementItem(itemId))
  }

  const handleRemove = () => {
    void execute(async () => {
      await removeItem(itemId)
      toast.success('محصول از سبد خرید حذف شد')
    })
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex items-center gap-3 border border-neutral-200 dark:border-neutral-700 rounded-xl p-1">
        <button
          type="button"
          onClick={handleIncrement}
          disabled={busy || quantity >= stocks}
          aria-label="افزایش تعداد"
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30"
        >
          <FaPlus className="text-xs" />
        </button>

        <span className="min-w-5 text-center font-bold">{quantity.toLocaleString('fa-IR')}</span>

        <button
          type="button"
          onClick={handleDecrement}
          disabled={busy}
          aria-label="کاهش تعداد"
          className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-30"
        >
          <FaMinus className="text-xs" />
        </button>
      </div>

      {showRemove && (
        <button
          type="button"
          onClick={() => {
            if (onRequestRemove) {
              onRequestRemove()
            } else {
              handleRemove()
            }
          }}
          disabled={busy}
          className="text-red-500 text-xs flex items-center gap-1 disabled:opacity-40"
        >
          <FaTrash />
          حذف
        </button>
      )}
    </div>
  )
}
