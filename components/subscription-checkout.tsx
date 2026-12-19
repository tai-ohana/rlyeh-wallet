'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { toast } from 'sonner'
import { createCheckoutSession } from '@/app/actions/stripe'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { WalletProduct } from '@/lib/subscription-products'

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null

interface SubscriptionCheckoutProps extends React.ComponentProps<typeof Button> {
  product: WalletProduct
}

/** 有料商品の購入ボタン。押すと Stripe の決済画面を開く。 */
export function SubscriptionCheckout({ product, children, ...props }: SubscriptionCheckoutProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)

  const fetchClientSecret = useCallback(async () => {
    const clientSecret = await createCheckoutSession(product.id)
    if (!clientSecret) throw new Error('決済画面を開けませんでした')
    return clientSecret
  }, [product.id])

  const handleComplete = useCallback(() => {
    setIsOpen(false)
    toast.success(`${product.name}を購入しました。反映まで少し時間がかかることがあります`)
    router.refresh()
  }, [product.name, router])

  return (
    <>
      <Button {...props} onClick={() => setIsOpen(true)}>{children}</Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{product.name}を購入</DialogTitle>
          </DialogHeader>
          {isOpen && (
            <EmbeddedCheckoutProvider
              stripe={stripePromise}
              options={{ fetchClientSecret, onComplete: handleComplete }}
            >
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
