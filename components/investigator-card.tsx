import Link from 'next/link'
import Image from 'next/image'
import { Tilt } from '@/components/tilt'
import type { Investigator, InvestigatorStatus } from '@/lib/types'

interface InvestigatorCardProps {
  investigator: Investigator
  href?: string
}

const STATUS_CONFIG: Record<InvestigatorStatus, { label: string; dot: string; pill: string }> = {
  active:  { label: '生存', dot: 'bg-emerald-400', pill: 'bg-black/65 text-emerald-300 border-emerald-400/40' },
  lost:    { label: 'ロスト', dot: 'bg-red-400',   pill: 'bg-black/65 text-red-300 border-red-400/40' },
  retired: { label: '引退', dot: 'bg-zinc-400',    pill: 'bg-black/65 text-zinc-300 border-zinc-400/40' },
}

export function InvestigatorCard({ investigator, href }: InvestigatorCardProps) {
  const status = STATUS_CONFIG[investigator.status]
  const count = investigator.sessions?.length ?? 0
  const dest = href ?? `/investigators/${investigator.id}`

  return (
    <Tilt max={9} glare className="group" innerClassName="rounded-2xl">
    <Link href={dest} className="block">
      {/* Aspect ratio: 2/3 (TCGカード縦型) */}
      <div className="relative aspect-[2/3] rounded-2xl overflow-hidden border border-brass/40 bg-zinc-900 thick transition-[box-shadow,border-color] duration-300 group-hover:thick-raised group-hover:border-brass/70">

        {/* Character image */}
        {investigator.avatar_url ? (
          <Image
            src={investigator.avatar_url}
            alt={investigator.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#2b3d5c] via-[#1a2740] to-[#101a2b]">
            <span className="text-5xl font-bold text-white/20 select-none">
              {investigator.name.slice(0, 1)}
            </span>
          </div>
        )}

        {/* Gradient overlay — bottom-heavy */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />

        {/* Status pill — top right */}
        <div className="absolute top-2.5 right-2.5">
          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border backdrop-blur-sm ${status.pill}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </span>
        </div>

        {/* Bottom info */}
        <div className="tilt-lift absolute bottom-0 left-0 right-0 p-3 space-y-1">
          {/* Name */}
          <p className="font-bold text-white text-sm leading-snug line-clamp-1 drop-shadow-md">
            {investigator.name}
          </p>

          {/* Occupation */}
          {investigator.occupation && (
            <p className="text-white/55 text-xs line-clamp-1">
              {investigator.occupation}
            </p>
          )}

          {/* Tags + session count */}
          <div className="flex items-end justify-between gap-1 pt-0.5">
            <div className="flex flex-wrap gap-1 min-w-0">
              {investigator.tags?.slice(0, 2).map(tag => (
                <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/10 text-white/60 leading-none whitespace-nowrap">
                  {tag}
                </span>
              ))}
            </div>
            {count > 0 && (
              <span className="text-[10px] text-white/35 shrink-0 whitespace-nowrap">
                {count}本
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
    </Tilt>
  )
}
