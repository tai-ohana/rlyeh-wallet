import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: ['h-7 w-7', 'h-3.5 w-3.5'],
  md: ['h-10 w-10', 'h-5 w-5'],
  lg: ['h-14 w-14', 'h-7 w-7'],
  xl: ['h-20 w-20', 'h-9 w-9'],
} as const

/** 刻印されたメダル風のアイコン。色は配信者テーマの影響を受けない */
export function Medal({
  icon: Icon,
  size = 'md',
  className,
}: {
  icon: ComponentType<{ className?: string }>
  size?: keyof typeof SIZES
  className?: string
}) {
  const [box, glyph] = SIZES[size]
  return (
    <span aria-hidden className={cn('medal inline-flex shrink-0 items-center justify-center rounded-full', box, className)}>
      <Icon className={glyph} />
    </span>
  )
}
