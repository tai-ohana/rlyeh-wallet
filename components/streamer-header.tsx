import Image from 'next/image'
import { Tilt } from '@/components/tilt'
import { cn } from '@/lib/utils'

/** 配信者ページの上部。ヘッダー画像の右下にミニキャラを立たせる */
export function StreamerHeader({
  headerImageUrl,
  miniCharacterUrl,
}: {
  headerImageUrl: string | null
  miniCharacterUrl: string | null
}) {
  if (!headerImageUrl && !miniCharacterUrl) return null

  return (
    <Tilt max={0}>
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl shadow-depth-2',
        headerImageUrl ? 'aspect-[5/2] bg-muted sm:aspect-[3/1]' : 'h-28 sm:h-40',
      )}
    >
      {headerImageUrl && (
        <Image src={headerImageUrl} alt="" fill priority sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover" />
      )}
      {miniCharacterUrl && (
        <div
          className="tilt-lift absolute -bottom-1.5 right-3 h-[88%] w-1/3 drop-shadow-[0_8px_10px_rgb(0_0_0/0.45)] sm:right-6"
          style={{ '--lift': '10px' } as React.CSSProperties}
        >
          <Image src={miniCharacterUrl} alt="" fill sizes="33vw" className="object-contain object-right-bottom" />
        </div>
      )}
    </div>
    </Tilt>
  )
}
