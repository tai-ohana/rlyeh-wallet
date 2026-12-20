'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

interface PendingImage {
  id: string
  image_url: string
  caption: string | null
  investigator: { id: string; name: string }
  play_report: {
    id: string
    scenario_name: string
    profile: { username: string; display_name: string | null } | null
  }
}

const COLUMNS = `
  id, image_url, caption,
  investigator:investigators!inner(id, name, user_id),
  play_report:play_reports!inner(id, scenario_name, profile:profiles!play_reports_user_id_fkey(username, display_name))
`

/** 他の人が自分の探索者に付けた画像。ギャラリーに載せるかどうかを選ぶ */
export function PendingImageTags() {
  const [images, setImages] = useState<PendingImage[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data, error } = await supabase
        .from('play_report_images')
        .select(COLUMNS)
        .eq('investigator_status', 'pending')
        .eq('investigator.user_id', user.id)
        .order('created_at', { ascending: false })
      if (error) console.error('[pending-image-tags]', error)
      setImages((data ?? []) as unknown as PendingImage[])
    }
    load()
  }, [])

  async function respond(image: PendingImage, accept: boolean) {
    setBusyId(image.id)
    const { error } = await createClient().rpc('respond_image_tag', { p_image_id: image.id, p_accept: accept })
    setBusyId(null)
    if (error) {
      console.error('[respond-image-tag]', error)
      toast.error('変更できませんでした')
      return
    }
    setImages((current) => current.filter((other) => other.id !== image.id))
    toast.success(accept ? `「${image.investigator.name}」のギャラリーに載せました` : '載せないようにしました')
  }

  if (images.length === 0) return null

  return (
    <section className="rounded-2xl border border-brass/40 bg-card p-4">
      <h2 className="text-sm font-semibold">探索者に付けられた画像（{images.length}件）</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">載せると、探索者のギャラリーで見られるようになります。</p>
      <ul className="mt-3 divide-y divide-border/60">
        {images.map((image) => {
          const author = image.play_report.profile
          return (
            <li key={image.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                <Image src={image.image_url} alt={image.caption || ''} fill sizes="64px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1 basis-40 text-sm">
                <p className="truncate font-medium">{image.investigator.name}</p>
                <Link href={`/reports/${image.play_report.id}`} className="block truncate text-xs text-muted-foreground hover:underline">
                  {author && `${author.display_name || author.username}さんの`}「{image.play_report.scenario_name}」
                </Link>
                {image.caption && <p className="mt-0.5 line-clamp-2 text-xs">{image.caption}</p>}
              </div>
              <div className="flex gap-2">
                <Button size="sm" disabled={busyId === image.id} onClick={() => respond(image, true)}>載せる</Button>
                <Button size="sm" variant="outline" disabled={busyId === image.id} onClick={() => respond(image, false)}>載せない</Button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
