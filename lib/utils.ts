import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    // サーバーと端末で日付が変わらないようにする
    timeZone: 'Asia/Tokyo',
  })
}

/** プレイ時間の表示。play_duration は「時間」で保存されている */
export function formatPlayHours(hours: number | null | undefined): string {
  if (!hours) return '—'
  if (hours < 1) return `${Math.round(hours * 60)}分`
  return `${Math.round(hours * 10) / 10}時間`
}

export function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}
