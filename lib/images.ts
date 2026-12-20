import type { SupabaseClient } from '@supabase/supabase-js'
import type { ImageType, PlayReportImage } from '@/lib/types'

export const IMAGE_TYPES: { value: ImageType; label: string }[] = [
  { value: 'still', label: 'スチル' },
  { value: 'portrait', label: '立ち絵' },
  { value: 'sheet', label: 'キャラシ' },
  { value: 'scene', label: 'シーン' },
  { value: 'other', label: 'その他' },
]

export const MAX_CAPTION_LENGTH = 200

/** 前の版で保存された種類や未設定は「その他」として扱う */
export function toImageType(value: string | null | undefined): ImageType {
  return IMAGE_TYPES.find((type) => type.value === value)?.value ?? 'other'
}

export function imageTypeLabel(value: string | null | undefined): string {
  const type = toImageType(value)
  return IMAGE_TYPES.find((t) => t.value === type)!.label
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
const MAX_FILE_SIZE = 5 * 1024 * 1024
export const IMAGE_ACCEPT = ALLOWED_TYPES.join(',')

/** アップロードできないファイルなら、その理由を返す */
export function imageFileError(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return 'JPG, PNG, GIF, WebP のみ対応しています'
  if (file.size > MAX_FILE_SIZE) return '画像は1枚5MBまでです'
  return null
}

/** 長い辺が maxDimension px を超えるときだけ縮める */
async function shrink(file: File, maxDimension: number): Promise<File> {
  // GIF は描き直すと動きが消えるので、そのまま送る
  if (!Number.isFinite(maxDimension) || file.type === 'image/gif') return file
  const bitmap = await createImageBitmap(file)
  const scale = maxDimension / Math.max(bitmap.width, bitmap.height)
  if (scale >= 1) {
    bitmap.close()
    return file
  }
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, 0.9))
  return blob ? new File([blob], file.name, { type: blob.type }) : file
}

export async function uploadImage(file: File, maxDimension = Infinity): Promise<string> {
  const body = new FormData()
  body.append('file', await shrink(file, maxDimension))
  const response = await fetch('/api/upload', { method: 'POST', body })
  if (!response.ok) throw new Error(`Upload failed: ${response.status}`)
  return (await response.json()).url
}

/** 保存先のファイルを消す。失敗しても画面の操作は止めない */
export async function deleteUploadedImage(url: string): Promise<void> {
  try {
    await fetch('/api/upload/delete', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
  } catch (error) {
    console.error('[delete-image]', error)
  }
}

/** 編集中の記録の画像。id があるものは保存済み */
export interface ReportImageDraft {
  id?: string
  image_url: string
  image_type: ImageType
  caption: string
  investigator_id: string | null
}

export function toImageDrafts(images: PlayReportImage[]): ReportImageDraft[] {
  return [...images]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image) => ({
      id: image.id,
      image_url: image.image_url,
      image_type: toImageType(image.image_type),
      caption: image.caption ?? '',
      investigator_id: image.investigator_id ?? null,
    }))
}

/**
 * 記録の画像を保存する。参加者を保存した後に呼ぶ（参加している探索者だけを紐付けられるため）。
 * 探索者の持ち主の承認が消えないよう、残っている画像は作り直さず更新する。
 */
export async function saveReportImages(
  supabase: SupabaseClient,
  reportId: string,
  drafts: ReportImageDraft[],
  saved: PlayReportImage[],
  linkedInvestigatorIds: string[],
): Promise<void> {
  const keptIds = new Set(drafts.map((draft) => draft.id))
  const removed = saved.filter((image) => !keptIds.has(image.id))
  if (removed.length > 0) {
    const { error } = await supabase
      .from('play_report_images')
      .delete()
      .in('id', removed.map((image) => image.id))
    if (error) throw error
  }

  const rows = drafts.map((draft, index) => ({
    id: draft.id,
    values: {
      image_type: draft.image_type,
      caption: draft.caption.trim() || null,
      // 参加者から外した探索者は、画像からも外す
      investigator_id:
        draft.investigator_id && linkedInvestigatorIds.includes(draft.investigator_id)
          ? draft.investigator_id
          : null,
      sort_order: index,
    },
    image_url: draft.image_url,
  }))

  const updates = await Promise.all(
    rows
      .filter((row) => row.id)
      .map((row) => supabase.from('play_report_images').update(row.values).eq('id', row.id!)),
  )
  const failed = updates.find((result) => result.error)
  if (failed) throw failed.error

  const added = rows.filter((row) => !row.id)
  if (added.length > 0) {
    const { error } = await supabase
      .from('play_report_images')
      .insert(added.map((row) => ({ ...row.values, play_report_id: reportId, image_url: row.image_url })))
    if (error) throw error
  }

  await Promise.all(removed.map((image) => deleteUploadedImage(image.image_url)))
}
