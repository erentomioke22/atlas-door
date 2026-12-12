'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  useCart,
  useEcommerce,
} from '@payloadcms/plugin-ecommerce/client/react'

import { verifyCartOwnership } from '@/actions/sync-cart-inventory'

export function useLinkCart(userId?: string | null) {
  const { cart, isLoading } = useCart()
  const { onLogin, refreshCart } = useEcommerce()

  const [linked, setLinked] = useState(false)
  const [isLinking, setIsLinking] = useState(false)
  const [error, setError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  const inFlightRef = useRef(false)
  const attemptedKeyRef = useRef<string | null>(null)

  const currentUserID = userId ? String(userId) : null
  const cartID = cart?.id ? Number(cart.id) : null

  const retry = useCallback(() => {
    if (inFlightRef.current) return

    attemptedKeyRef.current = null

    setLinked(false)
    setError(false)
    setIsLinking(false)
    setRetryCount((count) => count + 1)
  }, [])

  useEffect(() => {
    if (!currentUserID || !cartID || isLoading) {
      setLinked(false)
      return
    }

    const attemptKey = `${currentUserID}:${cartID}`

    if (attemptedKeyRef.current === attemptKey) {
      return
    }

    if (inFlightRef.current) return

    inFlightRef.current = true
    attemptedKeyRef.current = attemptKey

    setLinked(false)
    setError(false)
    setIsLinking(true)

    void (async () => {
      try {
        // تلاش برای اتصال سبد مهمان به حساب کاربری
        await onLogin()

        // بررسی واقعی مالکیت از دیتابیس
        const isOwner = await verifyCartOwnership(cartID)

        if (!isOwner) {
          throw new Error(
            'سبد خرید پس از ورود به حساب کاربری متصل نشده است.',
          )
        }

        // دریافت مجدد اطلاعات سبد
        await refreshCart()

        setLinked(true)
        setError(false)
      } catch (err) {
        console.error('Cart linking failed:', err)

        attemptedKeyRef.current = null
        setLinked(false)
        setError(true)
      } finally {
        inFlightRef.current = false
        setIsLinking(false)
      }
    })()

  }, [
    currentUserID,
    cartID,
    isLoading,
    onLogin,
    refreshCart,
    retryCount,
  ])

  return {
    cart,
    linked,
    error,
    isLinking,
    isLoading,
    retry,
  }
}