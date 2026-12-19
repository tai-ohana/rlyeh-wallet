import type { UserTier } from './types'

export interface WalletProduct {
  id: string
  tier: UserTier
  name: string
  description: string
  priceYen: number
  isOneTime: boolean
  isAvailable: boolean
  features: string[]
  highlighted?: boolean
}

// 現行プロダクト定義
// ウォレットは無料で取得できる。有料は配信者プランのみ。
// 配信者プランを販売するときは priceYen を決めて isAvailable を true にする。
export const WALLET_PRODUCTS: WalletProduct[] = [
  {
    id: 'free',
    tier: 'free',
    name: 'ウォレット未取得',
    description: 'ウォレットを取得する前の状態',
    priceYen: 0,
    isOneTime: false,
    isAvailable: true,
    features: [
      'セッション記録（無制限）',
      '画像アップロード（5枚/1200px）',
      '関連リンク（5個）',
      '感想メモ（500文字）',
      'フォロー・フレンド機能',
      'シナリオ希望設定（各5件）',
    ],
  },
  {
    id: 'wallet',
    tier: 'pro',
    name: 'ウォレット',
    description: '無料で取得して、すべての記録機能を使える',
    priceYen: 0,
    isOneTime: false,
    isAvailable: true,
    highlighted: true,
    features: [
      '基本機能のすべて',
      '画像アップロード（無制限/2400px）',
      '関連リンク（無制限）',
      '感想メモ（無制限・Markdown対応）',
      'フォロー・フレンド（無制限）',
      'カスタムタグ（5個）・フォルダ整理',
      'プライベートノート',
      'シナリオ希望設定（各30件）',
      'ウォレットバッジ表示',
    ],
  },
  {
    id: 'streamer',
    tier: 'streamer',
    name: '配信者プラン',
    description: 'TRPG配信者向け',
    priceYen: 0,                  // 価格は未定
    isOneTime: true,
    isAvailable: false,           // 未販売
    features: [
      'ウォレットの全機能',
      'YouTube動画埋め込み',
      'カスタムプロフィールURL',
      'ヘッダー画像・ミニキャラクター',
      'カスタムカラーテーマ',
      '視聴者コメント受付',
      '配信者バッジ表示',
    ],
  },
]

export function getProductByTier(tier: UserTier): WalletProduct | undefined {
  return WALLET_PRODUCTS.find(p => p.tier === tier)
}

export function getProductById(id: string): WalletProduct | undefined {
  return WALLET_PRODUCTS.find(p => p.id === id)
}

export function getAvailableProducts(): WalletProduct[] {
  return WALLET_PRODUCTS.filter(p => p.isAvailable)
}

// --- 後方互換エイリアス（旧コードが SubscriptionProduct を参照している場合）---
/** @deprecated WalletProduct を使ってください */
export type SubscriptionProduct = WalletProduct
/** @deprecated WALLET_PRODUCTS を使ってください */
export const SUBSCRIPTION_PRODUCTS = WALLET_PRODUCTS
