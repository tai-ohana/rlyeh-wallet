'use client'

import type { PointerEvent, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * マウスの位置に合わせて中身を傾ける。タッチ操作と「動きを減らす」設定では傾かない。
 * 中の .tilt-lift は傾きに合わせて少しずれ、手前に浮いて見える。
 */
export function Tilt({
  max = 7,
  glare = false,
  className,
  innerClassName,
  children,
}: {
  /** 最大の角度（度）。0 なら .tilt-lift のずれだけ */
  max?: number
  /** 角丸の要素を包むときは innerClassName に同じ角丸を渡す */
  glare?: boolean
  className?: string
  innerClassName?: string
  children: ReactNode
}) {
  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    const element = event.currentTarget
    const rect = element.getBoundingClientRect()
    element.style.setProperty('--tilt-x', String(((event.clientX - rect.left) / rect.width) * 2 - 1))
    element.style.setProperty('--tilt-y', String(((event.clientY - rect.top) / rect.height) * 2 - 1))
  }

  function handleLeave(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty('--tilt-x')
    event.currentTarget.style.removeProperty('--tilt-y')
  }

  return (
    <div className={className} onPointerMove={handleMove} onPointerLeave={handleLeave}>
      <div className={cn('tilt', innerClassName)} style={{ '--tilt-max': `${max}deg` } as React.CSSProperties}>
        {children}
        {glare && <span aria-hidden className="tilt-glare" />}
      </div>
    </div>
  )
}
