'use server'

import { stripe } from '@/lib/stripe'
import { getProductById } from '@/lib/subscription-products'
import { createClient } from '@/lib/supabase/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

/** 有料商品（現在は配信者プランのみ）の購入画面を作る。ウォレットは無料なので対象外。 */
export async function createCheckoutSession(productId: string) {
  const product = getProductById(productId)
  if (!product || !product.isAvailable || product.priceYen <= 0) {
    throw new Error('この商品は現在購入できません')
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('認証が必要です')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id, tier')
    .eq('id', user.id)
    .single()

  if (profile?.tier === product.tier) {
    throw new Error(`すでに${product.name}を購入済みです`)
  }

  // Get or create Stripe customer
  let customerId = profile?.stripe_customer_id

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: {
        supabase_user_id: user.id,
      },
    })
    customerId = customer.id

    const { error } = await getSupabaseAdmin()
      .from('profiles')
      .update({ stripe_customer_id: customerId })
      .eq('id', user.id)
    if (error) throw new Error('購入の準備に失敗しました')
  }

  const metadata = { supabase_user_id: user.id, tier: product.tier }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    ui_mode: 'embedded',
    redirect_on_completion: 'never',
    line_items: [
      {
        price_data: {
          currency: 'jpy',
          product_data: {
            name: `R'lyeh Wallet ${product.name}`,
            description: product.description,
          },
          unit_amount: product.priceYen,
        },
        quantity: 1,
      },
    ],
    mode: 'payment',
    payment_intent_data: { metadata },
    metadata,
  })

  return session.client_secret
}

export async function createCustomerPortalSession() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('認証が必要です')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  if (!profile?.stripe_customer_id) {
    throw new Error('お支払い情報がありません')
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/settings`,
  })

  return session.url
}
