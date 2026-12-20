'use client'

import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { IMAGE_TYPES, MAX_CAPTION_LENGTH } from '@/lib/images'
import type { ImageType } from '@/lib/types'
import { cn } from '@/lib/utils'

const NO_INVESTIGATOR = 'none'

interface ImageDetails {
  image_type: ImageType
  caption: string
  investigator_id?: string | null
}

/** 画像の種類・探索者・キャプションの入力欄 */
export function ImageDetailFields({
  label,
  value,
  onChange,
  investigators = [],
  disabled,
  className,
}: {
  /** どの画像の欄かを読み上げで区別する名前 */
  label: string
  value: ImageDetails
  onChange: (fields: Partial<ImageDetails>) => void
  /** 空なら探索者の欄を出さない */
  investigators?: { id: string; name: string }[]
  disabled?: boolean
  className?: string
}) {
  const linked = investigators.some((investigator) => investigator.id === value.investigator_id)
  return (
    <div className={cn('space-y-2', className)}>
      <div className={cn('grid gap-2', investigators.length > 0 && 'sm:grid-cols-2')}>
        <Select
          value={value.image_type}
          onValueChange={(type) => onChange({ image_type: type as ImageType })}
          disabled={disabled}
        >
          <SelectTrigger aria-label={`${label}の種類`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {IMAGE_TYPES.map((type) => (
              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {investigators.length > 0 && (
          <Select
            value={linked ? value.investigator_id! : NO_INVESTIGATOR}
            onValueChange={(id) => onChange({ investigator_id: id === NO_INVESTIGATOR ? null : id })}
            disabled={disabled}
          >
            <SelectTrigger aria-label={`${label}の探索者`} className="w-full min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_INVESTIGATOR}>探索者なし</SelectItem>
              {investigators.map((investigator) => (
                <SelectItem key={investigator.id} value={investigator.id}>{investigator.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      <Input
        aria-label={`${label}のキャプション`}
        value={value.caption}
        onChange={(e) => onChange({ caption: e.target.value })}
        placeholder="キャプション（任意）"
        maxLength={MAX_CAPTION_LENGTH}
        disabled={disabled}
      />
    </div>
  )
}
