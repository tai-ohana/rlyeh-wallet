import { createLucideIcon } from 'lucide-react'

/** ウォレット所有者の印。財布のベルトと留め具 */
export const Clasp = createLucideIcon('Clasp', [
  ['path', { d: 'M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2', key: 'body' }],
  ['path', { d: 'M21 8h-6a4 4 0 0 0 0 8h6Z', key: 'belt' }],
  ['circle', { cx: '15.5', cy: '12', r: '1', key: 'stud' }],
])

/** 配信者の印。灯台 */
export const Lighthouse = createLucideIcon('Lighthouse', [
  ['path', { d: 'M9 9 7.5 21h9L15 9', key: 'tower' }],
  ['path', { d: 'M8 9h8', key: 'deck' }],
  ['path', { d: 'M9.5 9V6L12 3.5 14.5 6v3', key: 'lamp' }],
  ['path', { d: 'M8.2 15.5h7.6', key: 'band' }],
  ['path', { d: 'M5 21h14', key: 'ground' }],
  ['path', { d: 'm6 6-3.5-1.5', key: 'beam-l1' }],
  ['path', { d: 'm18 6 3.5-1.5', key: 'beam-r1' }],
  ['path', { d: 'M5.5 9.5 3 10.5', key: 'beam-l2' }],
  ['path', { d: 'm18.5 9.5 2.5 1', key: 'beam-r2' }],
])
