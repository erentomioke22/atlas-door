// 'use client'

// import { useState } from 'react'
// import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
// import { FaPlus, FaMinus } from 'react-icons/fa'
// import { toast } from 'sonner'

// interface Props {
//   productId: string | number
//   variantId: string | number
//   stocks?: number
//   disabled?: boolean
//   className?: string
// }

// function toNumericId(id: string | number): number | null {
//   const value = Number(id)

//   return Number.isSafeInteger(value) && value > 0
//     ? value
//     : null
// }

// export default function AddToCartButton({
//   productId,
//   variantId,
//   stocks = 0,
//   disabled = false,
//   className = '',
// }: Props) {
//   const {
//     cart,
//     addItem,
//     removeItem,
//     incrementItem,
//     decrementItem,
//     isLoading,
//   } = useCart()

//   const [processing, setProcessing] = useState(false)

//   const numericProductId = toNumericId(productId)
//   const numericVariantId = toNumericId(variantId)

//   const cartItem = cart?.items?.find((item) => {
//     const itemProductId =
//       typeof item.product === 'object'
//         ? item.product?.id
//         : item.product

//     const itemVariantId =
//       typeof item.variant === 'object'
//         ? item.variant?.id
//         : item.variant

//     return (
//       Number(itemProductId) === numericProductId &&
//       Number(itemVariantId) === numericVariantId
//     )
//   })

//   const quantity = Number(cartItem?.quantity ?? 0)
//   const isBusy = processing || isLoading
//   const unavailable = disabled || stocks <= 0

//   const execute = async (action: () => Promise<unknown>) => {
//     if (isBusy) return

//     setProcessing(true)

//     try {
//       await action()
//     } catch (error) {
//       console.error('Cart operation failed:', error)
//       toast.error('عملیات سبد خرید ناموفق بود')
//     } finally {
//       setProcessing(false)
//     }
//   }

//   const handleAdd = () => {
//     if (unavailable) {
//       toast.error('این محصول موجود نیست')
//       return
//     }

//     if (numericProductId === null || numericVariantId === null) {
//       toast.error('شناسه محصول یا واریانت معتبر نیست')
//       return
//     }

//     void execute(async () => {
//       await addItem({
//         product: numericProductId,
//         variant: numericVariantId,
//       })

//       toast.success('محصول به سبد خرید اضافه شد')
//     })
//   }

//   const handleIncrement = () => {
//     if (!cartItem?.id) return

//     if (quantity >= stocks) {
//       toast.error(`حداکثر موجودی ${stocks} عدد است`)
//       return
//     }

//     void execute(async () => {
//       await incrementItem(cartItem.id!)
//     })
//   }

//   const handleDecrement = () => {
//     if (!cartItem?.id) return

//     void execute(async () => {
//       await decrementItem(cartItem.id!)
//     })
//   }

//   const handleRemove = () => {
//     if (!cartItem?.id) return

//     void execute(async () => {
//       await removeItem(cartItem.id!)
//       toast.success('محصول از سبد خرید حذف شد')
//     })
//   }

//   if (quantity === 0) {
//     return (
//       <button
//         type="button"
//         onClick={handleAdd}
//         disabled={unavailable || isBusy || numericProductId === null || numericVariantId === null}
//         className={`rounded-xl px-5 py-3 bg-black text-white dark:bg-white dark:text-black disabled:opacity-50 transition ${className}`}
//       >
//         {unavailable
//           ? 'ناموجود'
//           : isBusy
//             ? 'در حال افزودن...'
//             : 'افزودن به سبد خرید'}
//       </button>
//     )
//   }

//   return (
//     <div className={`flex items-center gap-3 ${className}`}>
//       <button
//         type="button"
//         onClick={handleIncrement}
//         disabled={isBusy || quantity >= stocks}
//         aria-label="افزایش تعداد"
//         className="p-3 rounded-xl border disabled:opacity-40"
//       >
//         <FaPlus />
//       </button>

//       <span className="min-w-6 text-center font-bold">
//         {quantity.toLocaleString('fa-IR')}
//       </span>

//       <button
//         type="button"
//         onClick={handleDecrement}
//         disabled={isBusy}
//         aria-label="کاهش تعداد"
//         className="p-3 rounded-xl border disabled:opacity-40"
//       >
//         <FaMinus />
//       </button>

//       <button
//         type="button"
//         onClick={handleRemove}
//         disabled={isBusy}
//         className="text-sm text-red-500 mr-2"
//       >
//         حذف
//       </button>
//     </div>
//   )
// }



'use client'

import { useState } from 'react'
import { useCart } from '@payloadcms/plugin-ecommerce/client/react'
import { toast } from 'sonner'
import CartQuantityControls from './CartQuantityControls'

interface Props {
  productId: string | number
  variantId: string | number
  stocks?: number
  disabled?: boolean
  className?: string
}

function toNumericId(id: string | number): number | null {
  const value = Number(id)

  return Number.isSafeInteger(value) && value > 0
    ? value
    : null
}

export default function AddToCartButton({
  productId,
  variantId,
  stocks = 0,
  disabled = false,
  className = '',
}: Props) {
  const { cart, addItem, isLoading } = useCart()

  const [processing, setProcessing] = useState(false)

  const numericProductId = toNumericId(productId)
  const numericVariantId = toNumericId(variantId)

  const cartItem = cart?.items?.find((item) => {
    const itemProductId =
      typeof item.product === 'object'
        ? item.product?.id
        : item.product

    const itemVariantId =
      typeof item.variant === 'object'
        ? item.variant?.id
        : item.variant

    return (
      Number(itemProductId) === numericProductId &&
      Number(itemVariantId) === numericVariantId
    )
  })

  const quantity = Number(cartItem?.quantity ?? 0)

  const unavailable = disabled || stocks <= 0
  const busy = processing || isLoading

  const handleAdd = async () => {
    if (busy || unavailable) return

    if (numericProductId === null || numericVariantId === null) {
      toast.error('شناسه محصول یا واریانت معتبر نیست')
      return
    }

    setProcessing(true)

    try {
      await addItem({
        product: numericProductId,
        variant: numericVariantId,
      })

      toast.success('محصول به سبد خرید اضافه شد')
    } catch (error) {
      console.error(error)
      toast.error('افزودن محصول ناموفق بود')
    } finally {
      setProcessing(false)
    }
  }

  if (quantity > 0 && cartItem?.id) {
    return (
      <CartQuantityControls
        itemId={cartItem.id}
        quantity={quantity}
        stocks={stocks}
        className={className}
      />
    )
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={
        unavailable ||
        busy ||
        numericProductId === null ||
        numericVariantId === null
      }
      className={`rounded-xl px-5 py-3 bg-black text-white dark:bg-white dark:text-black disabled:opacity-50 transition ${className}`}
    >
      {unavailable
        ? 'ناموجود'
        : busy
          ? 'در حال افزودن...'
          : 'افزودن به سبد خرید'}
    </button>
  )
}
