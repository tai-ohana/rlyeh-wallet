'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import type { Investigator } from '@/lib/types'

type Option = Pick<Investigator, 'id' | 'name' | 'occupation' | 'avatar_url' | 'status'>

const OPTION_COLUMNS = 'id, name, occupation, avatar_url, status'
const STATUS_LABELS = { active: null, lost: 'ロスト', retired: '引退' } as const

export interface InvestigatorValue {
  investigator_id: string | null
  character_name: string
}

interface InvestigatorSelectProps {
  id?: string
  /** 参加者のユーザー。この人の探索者だけを選べる */
  userId: string | null
  value: InvestigatorValue
  onChange: (value: InvestigatorValue) => void
  disabled?: boolean
}

/** PC名の入力欄。登録済みの探索者を選ぶと紐付き、選ばなければ名前だけを記録する。 */
export function InvestigatorSelect({ id, userId, value, onChange, disabled }: InvestigatorSelectProps) {
  const [options, setOptions] = useState<Option[]>([])
  const [isOwn, setIsOwn] = useState(false)
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    setOptions([])
    setIsOwn(false)
    if (!userId) return

    async function load() {
      const supabase = createClient()
      const [{ data: { user } }, { data }] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('investigators')
          .select(OPTION_COLUMNS)
          .eq('user_id', userId)
          .order('updated_at', { ascending: false }),
      ])
      if (cancelled) return
      setIsOwn(user?.id === userId)
      setOptions((data ?? []) as Option[])
    }
    load()
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [])

  function select(option: Option) {
    onChange({ investigator_id: option.id, character_name: option.name })
    setOpen(false)
  }

  async function createAndSelect(name: string) {
    setCreating(true)
    const { data, error } = await createClient()
      .from('investigators')
      .insert({ user_id: userId, name })
      .select(OPTION_COLUMNS)
      .single()
    setCreating(false)
    if (error) {
      console.error('[investigator-select]', error)
      toast.error('探索者の登録に失敗しました')
      return
    }
    setOptions((current) => [data as Option, ...current])
    select(data as Option)
    toast.success(`「${name}」を探索者に登録しました`)
  }

  if (value.investigator_id) {
    const linked = options.find((option) => option.id === value.investigator_id)
    return (
      <div className="flex h-9 items-center gap-2 rounded-md border border-primary/40 bg-primary/5 pl-1.5 pr-1">
        <InvestigatorAvatar name={value.character_name} url={linked?.avatar_url} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{value.character_name}</span>
        <button
          type="button"
          aria-label={`${value.character_name}の紐付けを外す`}
          disabled={disabled}
          onClick={() => onChange({ investigator_id: null, character_name: '' })}
          className="rounded p-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    )
  }

  const typed = value.character_name.trim()
  const matches = options.filter(
    (option) => !typed || option.name.toLowerCase().includes(typed.toLowerCase()),
  )
  const canCreate = isOwn && typed !== '' && !options.some((option) => option.name === typed)

  return (
    <div ref={containerRef} className="relative">
      <Input
        id={id}
        value={value.character_name}
        onChange={(e) => {
          onChange({ investigator_id: null, character_name: e.target.value })
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
        placeholder={options.length > 0 ? '探索者を選ぶ、または名前を入力' : '探索者名'}
        disabled={disabled || creating}
        autoComplete="off"
      />
      {open && (matches.length > 0 || canCreate) && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-border bg-popover shadow-lg">
          {matches.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => select(option)}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-accent/50"
            >
              <InvestigatorAvatar name={option.name} url={option.avatar_url} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{option.name}</span>
                {option.occupation && (
                  <span className="block truncate text-xs text-muted-foreground">{option.occupation}</span>
                )}
              </span>
              {STATUS_LABELS[option.status] && (
                <span className="text-xs text-muted-foreground">{STATUS_LABELS[option.status]}</span>
              )}
            </button>
          ))}
          {canCreate && (
            <button
              type="button"
              disabled={creating}
              onClick={() => createAndSelect(typed)}
              className="flex w-full items-center gap-2.5 border-t border-border/50 px-3 py-2.5 text-left text-sm first:border-t-0 hover:bg-accent/50"
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span className="min-w-0 truncate">「{typed}」を探索者に登録して選ぶ</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function InvestigatorAvatar({ name, url }: { name: string; url?: string | null }) {
  return (
    <Avatar className="h-6 w-6 shrink-0 rounded-md">
      <AvatarImage src={url || undefined} className="rounded-md object-cover" />
      <AvatarFallback className="rounded-md text-[10px]">{name.slice(0, 1)}</AvatarFallback>
    </Avatar>
  )
}
