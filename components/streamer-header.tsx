import Image from 'next/image'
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
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl',
        headerImageUrl ? 'aspect-[5/2] bg-muted sm:aspect-[3/1]' : 'h-28 sm:h-40',
      )}
    >
      {headerImageUrl && (
        <Image src={headerImageUrl} alt="" fill priority sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover" />
      )}
      {miniCharacterUrl && (
        <div className="absolute bottom-0 right-3 h-[85%] w-1/3 sm:right-6">
          <Image src={miniCharacterUrl} alt="" fill sizes="33vw" className="object-contain object-right-bottom" />
        </div>
      )}
    </div>
  )
}
