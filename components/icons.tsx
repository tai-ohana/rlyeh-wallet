import { createLucideIcon, Wallet } from 'lucide-react'

/** ウォレット所有者の印。メニューの「ウォレット」と同じ絵を使う */
export const Clasp = Wallet

/** 配信者の印。灯台。lucide の他のアイコンと並べても浮かないよう、線の数を抑える */
export const Lighthouse = createLucideIcon('Lighthouse', [
  ['path', { d: 'M9 10 7 21h10l-2-11', key: 'tower' }],
  ['path', { d: 'M7 10h10', key: 'deck' }],
  ['path', { d: 'M9 10V6l3-3 3 3v4', key: 'lamp' }],
  ['path', { d: 'M5 6H2', key: 'beam-l' }],
  ['path', { d: 'M22 6h-3', key: 'beam-r' }],
])
