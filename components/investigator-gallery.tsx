'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BookOpen, Images, ImagePlus, Loader2, Lock, Trash2, UserRound, X } from 'lucide-react'
import { toast } from 'sonner'
import { ImageDetailFields } from '@/components/image-detail-fields'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  deleteUploadedImage,
  IMAGE_ACCEPT,
  IMAGE_TYPES,
  imageFileError,
  imageTypeLabel,
  toImageType,
  uploadImage,
} from '@/lib/images'
import { createClient } from '@/lib/supabase/client'
import { getProfileLimits } from '@/lib/tier-limits'
import type { ImageType, InvestigatorImage, Profile } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ReportSource {
  id: string
  scenario_name: string
  user_id: string
  profile: { username: string; display_name: string | null } | null
}

interface GalleryItem {
  id: string
  image_url: string
  image_type: ImageType
  caption: string
  created_at: string
  /** 記録から来た画像だけにある。なければ探索者に直接追加した画像 */
  report?: ReportSource
  isPublic: boolean
}

const REPORT_IMAGE_COLUMNS = `
  id, image_url, image_type, caption, created_at,
  play_report:play_reports!inner(id, scenario_name, user_id, profile:profiles!play_reports_user_id_fkey(username, display_name))
`

/** 探索者の画像。記録で紐付けた画像と、直接追加した画像をまとめて見せる */
export function InvestigatorGallery({
  investigatorId,
  name,
  isOwn,
  onAvatarChanged,
}: {
  investigatorId: string
  name: string
  isOwn: boolean
  onAvatarChanged: () => void
}) {
  const [items, setItems] = useState<GalleryItem[] | null>(null)
  const [filter, setFilter] = useState<ImageType | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [limits, setLimits] = useState(() => getProfileLimits(null))
  const inputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [fromReports, own] = await Promise.all([
      supabase
        .from('play_report_images')
        .select(REPORT_IMAGE_COLUMNS)
        .eq('investigator_id', investigatorId)
        .eq('investigator_status', 'approved'),
      supabase.from('investigator_images').select('*').eq('investigator_id', investigatorId),
    ])
    if (fromReports.error || own.error) console.error('[investigator-gallery]', fromReports.error ?? own.error)

    const reportItems = ((fromReports.data ?? []) as unknown as (InvestigatorImage & { play_report: ReportSource })[])
      .map((image) => ({ ...toItem(image), report: image.play_report, isPublic: true }))
    const ownItems = ((own.data ?? []) as InvestigatorImage[])
      .map((image) => ({ ...toItem(image), isPublic: image.is_public }))
    setItems([...ownItems, ...reportItems].sort((a, b) => b.created_at.localeCompare(a.created_at)))
  }, [investigatorId])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!isOwn) return
    async function loadLimits() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setLimits(getProfileLimits(data as Profile | null))
    }
    loadLimits()
  }, [isOwn])

  if (!items) return null
  if (items.length === 0 && !isOwn) return null

  const ownCount = items.filter((item) => !item.report).length
  const isFull = ownCount >= limits.maxImages
  const usedTypes = IMAGE_TYPES.filter((type) => items.some((item) => item.image_type === type.value))
  // 絞り込んでいた種類の画像がなくなったら、すべてに戻す
  const activeFilter = usedTypes.some((type) => type.value === filter) ? filter : 'all'
  const visible = items.filter((item) => activeFilter === 'all' || item.image_type === activeFilter)
  const openItem = items.find((item) => item.id === openId)

  async function handleFiles(files: File[]) {
    const accepted = files.slice(0, limits.maxImages - ownCount)
    const invalid = accepted.map(imageFileError).find(Boolean)
    if (invalid) {
      toast.error('アップロードできない画像があります', { description: invalid })
      return
    }
    if (accepted.length < files.length) toast.info(`追加できるのは最大${limits.maxImages}枚です`)

    setUploading(true)
    let lastId: string | null = null
    try {
      for (const file of accepted) {
        const image_url = await uploadImage(file, limits.maxImageSize)
        const { data, error } = await createClient()
          .from('investigator_images')
          .insert({ investigator_id: investigatorId, image_url })
          .select('id')
          .single()
        if (error) {
          deleteUploadedImage(image_url)
          throw error
        }
        lastId = data.id
      }
      // 1枚だけなら、このあと開く画面に公開の状態が出るので知らせない
      if (accepted.length > 1) {
        toast.success('画像を追加しました', { description: '公開に切り替えるまで、自分だけに見えます' })
      }
    } catch (error) {
      console.error('[investigator-gallery]', error)
      toast.error('画像を追加できませんでした')
    } finally {
      await load()
      setUploading(false)
      // 1枚だけなら、続けて種類とキャプションを付けられるように開く
      if (accepted.length === 1) setOpenId(lastId)
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Images className="h-4 w-4 text-muted-foreground" />
          ギャラリー
          {items.length > 0 && <span className="text-sm font-normal text-muted-foreground">{items.length}</span>}
        </h2>
        {isOwn && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                e.target.value = ''
                if (files.length > 0) handleFiles(files)
              }}
            />
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={uploading || isFull}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
              画像を追加
            </Button>
          </>
        )}
      </div>
      {isOwn && isFull && (
        <p className="text-xs text-muted-foreground">
          直接追加できるのは{limits.maxImages}枚までです。ウォレットを取得すると上限がなくなります。
        </p>
      )}

      {usedTypes.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="画像の種類で絞り込む">
          {[{ value: 'all' as const, label: 'すべて' }, ...usedTypes].map((type) => (
            <button
              key={type.value}
              type="button"
              aria-pressed={activeFilter === type.value}
              onClick={() => setFilter(type.value)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                activeFilter === type.value
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              {type.label}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          立ち絵やキャラシを追加できます。記録の画像でこの探索者を選ぶと、ここにも並びます。
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setOpenId(item.id)}
              aria-label={[imageTypeLabel(item.image_type), item.caption].filter(Boolean).join(' ')}
              className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <Image
                src={item.image_url}
                alt=""
                fill
                sizes="(max-width: 640px) 33vw, 160px"
                className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              />
              {item.image_type !== 'other' && (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">
                  {imageTypeLabel(item.image_type)}
                </span>
              )}
              {!item.isPublic && (
                <span className="absolute right-1.5 top-1.5 rounded-full bg-black/65 p-1.5 text-white">
                  <Lock className="h-3 w-3" />
                  <span className="sr-only">自分だけ</span>
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <Dialog open={!!openItem} onOpenChange={(open) => !open && setOpenId(null)}>
        {openItem && (
          <GalleryDialog
            key={openItem.id}
            item={openItem}
            investigatorId={investigatorId}
            name={name}
            isOwn={isOwn}
            onChanged={load}
            onClose={() => setOpenId(null)}
            onAvatarChanged={onAvatarChanged}
          />
        )}
      </Dialog>
    </section>
  )
}

function toItem(image: InvestigatorImage) {
  return {
    id: image.id,
    image_url: image.image_url,
    image_type: toImageType(image.image_type),
    caption: image.caption ?? '',
    created_at: image.created_at,
  }
}

function GalleryDialog({
  item,
  investigatorId,
  name,
  isOwn,
  onChanged,
  onClose,
  onAvatarChanged,
}: {
  item: GalleryItem
  investigatorId: string
  name: string
  isOwn: boolean
  onChanged: () => Promise<void>
  onClose: () => void
  onAvatarChanged: () => void
}) {
  const { report } = item
  const [draft, setDraft] = useState({
    image_type: item.image_type,
    caption: item.caption,
    is_public: item.isPublic,
  })
  const [busy, setBusy] = useState(false)
  const canEdit = isOwn && !report

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    try {
      await action()
    } catch (error) {
      console.error('[investigator-gallery]', error)
      toast.error(failure)
    } finally {
      setBusy(false)
    }
  }

  const save = () =>
    run(async () => {
      const { error } = await createClient()
        .from('investigator_images')
        .update({ ...draft, caption: draft.caption.trim() || null })
        .eq('id', item.id)
      if (error) throw error
      await onChanged()
      toast.success('保存しました')
      onClose()
    }, '保存できませんでした')

  const remove = () =>
    run(async () => {
      const { error } = await createClient().from('investigator_images').delete().eq('id', item.id)
      if (error) throw error
      await deleteUploadedImage(item.image_url)
      onClose()
      await onChanged()
      toast.success('画像を削除しました')
    }, '削除できませんでした')

  async function respond(accept: boolean) {
    const { error } = await createClient().rpc('respond_image_tag', { p_image_id: item.id, p_accept: accept })
    if (error) throw error
    await onChanged()
  }

  const hide = () =>
    run(async () => {
      onClose()
      await respond(false)
      toast.success('ギャラリーから外しました', {
        description: '元の記録には残っています',
        action: { label: '元に戻す', onClick: () => run(() => respond(true), '戻せませんでした') },
      })
    }, '外せませんでした')

  const setAsAvatar = () =>
    run(async () => {
      // 元の画像を消してもアイコンが残るよう、複製して使う
      const blob = await (await fetch(item.image_url)).blob()
      const avatar_url = await uploadImage(new File([blob], item.image_url.split('/').pop()!, { type: blob.type }), 1200)
      const { error } = await createClient().from('investigators').update({ avatar_url }).eq('id', investigatorId)
      if (error) throw error
      toast.success(`「${name}」のアイコンにしました`)
      onAvatarChanged()
    }, 'アイコンにできませんでした')

  return (
    <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
      <DialogTitle className="pr-8 text-base">{canEdit ? '画像の情報' : imageTypeLabel(item.image_type)}</DialogTitle>
      <DialogDescription className="sr-only">{name}の画像</DialogDescription>
      <div className="relative h-[52dvh] overflow-hidden rounded-xl bg-muted">
        <Image src={item.image_url} alt={item.caption} fill sizes="(max-width: 672px) 100vw, 640px" className="object-contain" />
      </div>

      {!canEdit && item.caption && <p className="whitespace-pre-wrap break-words text-sm">{item.caption}</p>}
      {report && (
        <Link href={`/reports/${report.id}`} className="flex w-fit max-w-full items-center gap-2 text-sm underline-offset-4 hover:underline">
          <BookOpen className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">
            {report.scenario_name}
            {report.profile && (
              <span className="text-muted-foreground">（{report.profile.display_name || report.profile.username}の記録）</span>
            )}
          </span>
        </Link>
      )}

      {canEdit && (
        <>
          <ImageDetailFields
            label="画像"
            value={draft}
            onChange={(fields) => setDraft((current) => ({ ...current, ...fields }))}
            disabled={busy}
          />
          <div className="flex items-center justify-between gap-4 rounded-xl border border-border px-3 py-2.5">
            <Label htmlFor="image-public" className="flex-col items-start gap-0.5">
              公開する
              <span className="text-xs font-normal text-muted-foreground">
                {draft.is_public ? '誰でも見られます' : '自分だけに見えます'}
              </span>
            </Label>
            <Switch
              id="image-public"
              checked={draft.is_public}
              onCheckedChange={(is_public) => setDraft((current) => ({ ...current, is_public }))}
              disabled={busy}
            />
          </div>
        </>
      )}

      {isOwn && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={setAsAvatar}>
            <UserRound className="h-3.5 w-3.5" />
            アイコンにする
          </Button>
          {report ? (
            <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={hide}>
              <X className="h-3.5 w-3.5" />
              ギャラリーから外す
            </Button>
          ) : (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-1.5 text-destructive" disabled={busy}>
                    <Trash2 className="h-3.5 w-3.5" />
                    削除
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>画像を削除しますか？</AlertDialogTitle>
                    <AlertDialogDescription>この操作は元に戻せません。</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>キャンセル</AlertDialogCancel>
                    <AlertDialogAction onClick={remove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      削除する
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button size="sm" className="ml-auto" disabled={busy} onClick={save}>保存</Button>
            </>
          )}
        </div>
      )}
    </DialogContent>
  )
}
