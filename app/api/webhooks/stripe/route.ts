import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe'
import { getSupabaseAdmin } from '@/lib/supabase/admin'
import type Stripe from 'stripe'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        await handleCheckoutComplete(session)
        break
      }

      // Keep payment_intent.succeeded as a fallback for one-time payments
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        await handlePaymentIntentSucceeded(paymentIntent)
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook handler error:', error)
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }
}

async function handleCheckoutComplete(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.supabase_user_id

  if (!userId) {
    console.error('Missing supabase_user_id in checkout session metadata')
    return
  }

  // 銀行振込などの後払いでは未入金のまま届く。入金後の payment_intent.succeeded で反映する
  if (session.mode !== 'payment' || session.payment_status === 'unpaid') return

  await grantPaidTier(userId, session.metadata?.tier, session.customer)
}

// Fallback: checkout.session.completed を取りこぼしても、同じ metadata を持つこちらで反映する
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const userId = paymentIntent.metadata?.supabase_user_id
  if (!userId) return

  await grantPaidTier(userId, paymentIntent.metadata?.tier, paymentIntent.customer)
}

/** 購入したプランを反映する。期限なし。二重に届いても、上位のプランを下げない。 */
async function grantPaidTier(
  userId: string,
  purchasedTier: string | undefined,
  customer: string | { id: string } | null,
) {
  // 'pro' は旧ウォレット（買い切り）の購入。無料化の前に始まった決済が届く場合に備えて残す
  const tier = purchasedTier === 'streamer' ? 'streamer' : 'pro'

  const { data: profile, error: fetchError } = await getSupabaseAdmin()
    .from('profiles')
    .select('tier')
    .eq('id', userId)
    .single()

  if (fetchError) throw fetchError
  if (profile.tier === tier || profile.tier === 'streamer') return

  const { error } = await getSupabaseAdmin()
    .from('profiles')
    .update({
      tier,
      stripe_customer_id: typeof customer === 'string' ? customer : customer?.id ?? null,
      stripe_subscription_id: null,
      tier_started_at: new Date().toISOString(),
      tier_expires_at: null,
      is_pro: true,
      is_streamer: tier === 'streamer',
      former_tier: null,
    })
    .eq('id', userId)

  // 失敗は 500 で返し、Stripe に再送させる
  if (error) throw error
}
