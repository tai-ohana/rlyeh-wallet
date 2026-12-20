'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ImagePlus, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { ImageDetailFields } from '@/components/image-detail-fields'
import { Button } from '@/components/ui/button'
import {
  deleteUploadedImage,
  IMAGE_ACCEPT,
  imageFileError,
  uploadImage,
  type ReportImageDraft,
} from '@/lib/images'
import { cn } from '@/lib/utils'

interface ReportImagesEditorProps {
  images: ReportImageDraft[]
  onChange: (update: (current: ReportImageDraft[]) => ReportImageDraft[]) => void
  /** この記録に紐付いている探索者 */
  investigators: { id: string; name: string }[]
  maxImages: number
  maxDimension: number
  disabled?: boolean
}

/** 記録の追加画像。1枚ごとに種類・探索者・キャプションを付けられる */
export function ReportImagesEditor({
  images,
  onChange,
  investigators,
  maxImages,
  maxDimension,
  disabled = false,
}: ReportImagesEditorProps) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const hasLimit = Number.isFinite(maxImages)
  const isFull = images.length >= maxImages

  async function handleFiles(files: File[]) {
    const accepted = files.slice(0, maxImages - images.length)
    const invalid = accepted.map(imageFileError).find(Boolean)
    if (invalid) {
      toast.error('アップロードできない画像があります', { description: invalid })
      return
    }
    if (accepted.length < files.length) toast.info(`追加できるのは最大${maxImages}枚です`)

    setUploading(true)
    try {
      for (const file of accepted) {
        const image_url = await uploadImage(file, maxDimension)
        onChange((current) => [
          ...current,
          { image_url, image_type: 'other', caption: '', investigator_id: null },
        ])
      }
    } catch (error) {
      console.error('[report-images]', error)
      toast.error('アップロードに失敗しました')
    } finally {
      setUploading(false)
    }
  }

  function update(url: string, fields: Partial<ReportImageDraft>) {
    onChange((current) => current.map((image) => (image.image_url === url ? { ...image, ...fields } : image)))
  }

  function remove(image: ReportImageDraft) {
    // 保存済みの画像は、記録を保存したときに消す。編集をやめれば元のまま残る
    if (!image.id) deleteUploadedImage(image.image_url)
    onChange((current) => current.filter((other) => other.image_url !== image.image_url))
  }

  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <ul className="space-y-3">
          {images.map((image, index) => (
            <li key={image.image_url} className="flex gap-3 rounded-xl border border-border/60 p-3">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-muted sm:h-28 sm:w-28">
                <Image src={image.image_url} alt={`追加画像 ${index + 1}`} fill sizes="112px" className="object-cover" />
              </div>
              <ImageDetailFields
                className="min-w-0 flex-1"
                label={`追加画像 ${index + 1}`}
                value={image}
                onChange={(fields) => update(image.image_url, fields)}
                investigators={investigators}
                disabled={disabled}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`追加画像 ${index + 1} を外す`}
                onClick={() => remove(image)}
                disabled={disabled}
                className="-mr-1.5 -mt-1.5 h-8 w-8 shrink-0 text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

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
      {!isFull && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || disabled}
          className={cn(
            'flex h-20 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-sm text-muted-foreground transition-colors',
            'hover:border-primary/50 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          {uploading ? 'アップロード中...' : '画像を追加'}
          {hasLimit && !uploading && <span className="text-xs">{images.length}/{maxImages}枚</span>}
        </button>
      )}
      {isFull && (
        <p className="text-xs text-muted-foreground">
          {maxImages}枚まで追加しました。ウォレットを取得すると枚数の上限がなくなります。
        </p>
      )}
      {images.length > 0 && investigators.length === 0 && (
        <p className="text-xs text-muted-foreground">
          参加者に登録済みの探索者を紐付けると、画像にも探索者を付けられます。
        </p>
      )}
    </div>
  )
}
