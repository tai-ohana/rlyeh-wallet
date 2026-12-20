'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from 'sonner'
import { ArrowLeft, Edit2, Trash2, BookOpen, CalendarDays, Unlink } from 'lucide-react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import type { Investigator, InvestigatorSession, InvestigatorStatus } from '@/lib/types'
import { InvestigatorGallery } from '@/components/investigator-gallery'
import { LinkSessionDialog } from '@/components/link-session-dialog'
import { INVESTIGATOR_WITH_SESSIONS } from '@/lib/investigators'
import { formatDate } from '@/lib/utils'

const STATUS_CONFIG: Record<InvestigatorStatus, { label: string; pill: string }> = {
  active:  { label: '生存中',  pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  lost:    { label: 'ロスト',  pill: 'bg-red-500/20 text-red-300 border-red-500/30' },
  retired: { label: '引退',   pill: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30' },
}

const RESULT_LABELS: Record<string, { label: string; style: string }> = {
  survive: { label: '生還', style: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  lost:    { label: 'ロスト', style: 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/30' },
  dead:    { label: 'ロスト', style: 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/30' },
  insane:  { label: 'ロスト', style: 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/30' },
  other:   { label: 'その他', style: 'bg-zinc-500/20 text-zinc-600 dark:text-zinc-400 border-zinc-500/30' },
}

export default function InvestigatorDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [investigator, setInvestigator] = useState<Investigator | null>(null)
  const [isOwn, setIsOwn] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [{ data: { user } }, { data }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('investigators').select(INVESTIGATOR_WITH_SESSIONS).eq('id', id).maybeSingle(),
    ])
    if (!data) {
      router.replace('/investigators')
      return
    }
    const loaded = data as unknown as Investigator
    setInvestigator(loaded)
    setIsOwn(user?.id === loaded.user_id)
  }, [id, router])

  useEffect(() => {
    load()
  }, [load])

  async function unlinkSession(session: InvestigatorSession) {
    const { error } = await createClient().rpc('link_my_investigator', { p_participant_id: session.id })
    if (error) {
      console.error('[unlink-investigator]', error)
      toast.error('紐付けを外せませんでした')
      return
    }
    toast.success('紐付けを外しました')
    load()
  }

  async function handleDelete() {
    const supabase = createClient()
    const { error } = await supabase.from('investigators').delete().eq('id', id)
    if (error) { toast.error('削除に失敗しました'); return }
    toast.success('探索者を削除しました')
    router.push('/investigators')
  }

  if (!investigator) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="h-8 bg-muted/30 rounded animate-pulse w-32" />
        <div className="aspect-[3/1] bg-muted/30 rounded-2xl animate-pulse" />
      </div>
    )
  }

  const status = STATUS_CONFIG[investigator.status]
  const owner = investigator.profile
  const sessions = [...(investigator.sessions ?? [])].sort((a, b) =>
    b.play_report.play_date_start.localeCompare(a.play_report.play_date_start),
  )

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Link href={isOwn || !owner ? '/investigators' : `/user/${owner.username}`}>
          <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
        </Link>
        {isOwn && (
          <div className="flex gap-2">
            <Link href={`/investigators/${id}/edit`}>
              <Button variant="outline" size="sm" className="gap-1.5 bg-transparent">
                <Edit2 className="w-3.5 h-3.5" />
                編集
              </Button>
            </Link>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 bg-transparent text-destructive hover:text-destructive">
                  <Trash2 className="w-3.5 h-3.5" />
                  削除
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>探索者を削除しますか？</AlertDialogTitle>
                  <AlertDialogDescription>
                    「{investigator.name}」を削除します。セッション記録とPC名は残りますが、この探索者との紐付けはなくなります。この操作は元に戻せません。
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>キャンセル</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                    削除する
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {/* Hero card */}
      <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-zinc-900">
        {/* Background image (blurred) */}
        {investigator.avatar_url && (
          <div className="absolute inset-0">
            <Image src={investigator.avatar_url} alt="" fill className="object-cover blur-2xl opacity-30 scale-110" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />

        <div className="relative flex items-end gap-5 p-6">
          {/* Portrait */}
          <div className="relative w-28 h-40 shrink-0 rounded-xl overflow-hidden border border-white/10 shadow-xl shadow-black/40">
            {investigator.avatar_url ? (
              <Image src={investigator.avatar_url} alt={investigator.name} fill className="object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/30 to-zinc-800">
                <span className="text-3xl font-bold text-white/30">{investigator.name.slice(0, 1)}</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="pb-1 space-y-2 min-w-0">
            <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full border ${status.pill}`}>
              {status.label}
            </span>
            <h1 className="text-2xl font-bold text-white leading-tight">{investigator.name}</h1>
            {owner && (
              <Link href={`/user/${owner.username}`} className="flex w-fit items-center gap-1.5 text-sm text-white/70 hover:text-white">
                <Avatar className="h-5 w-5 rounded-md">
                  <AvatarImage src={owner.avatar_url || undefined} className="rounded-md" />
                  <AvatarFallback className="rounded-md text-[10px] text-foreground">{(owner.display_name || owner.username).slice(0, 1)}</AvatarFallback>
                </Avatar>
                {owner.display_name || owner.username}
              </Link>
            )}
            <div className="flex items-center gap-3 text-sm text-white/60 flex-wrap">
              {investigator.occupation && <span>{investigator.occupation}</span>}
              {investigator.age && <span>{/^\d+$/.test(investigator.age) ? `${investigator.age}歳` : investigator.age}</span>}
              <span>{sessions.length}セッション</span>
            </div>
            {/* Stats */}
            {(investigator.hp_max || investigator.mp_max || investigator.san_max) && (
              <div className="flex gap-3 text-xs">
                {investigator.hp_max && (
                  <span className="text-white/50">HP <span className="text-white/80 font-semibold">{investigator.hp_max}</span></span>
                )}
                {investigator.mp_max && (
                  <span className="text-white/50">MP <span className="text-white/80 font-semibold">{investigator.mp_max}</span></span>
                )}
                {investigator.san_max && (
                  <span className="text-white/50">SAN <span className="text-white/80 font-semibold">{investigator.san_current ?? '?'}/{investigator.san_max}</span></span>
                )}
              </div>
            )}
            {/* Tags */}
            {investigator.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {investigator.tags.map(tag => (
                  <span key={tag} className="text-[11px] px-2 py-0.5 rounded-md bg-white/10 text-white/60">{tag}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Backstory */}
      {investigator.backstory && (
        <Card className="bg-card border-border/50">
          <CardContent className="p-5">
            <p className="text-sm font-semibold text-muted-foreground mb-2">バックストーリー</p>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{investigator.backstory}</p>
          </CardContent>
        </Card>
      )}

      <InvestigatorGallery
        investigatorId={id}
        name={investigator.name}
        isOwn={isOwn}
        onAvatarChanged={load}
      />

      {/* Session history */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-muted-foreground" />
            セッション履歴
          </h2>
          {isOwn && (
            <LinkSessionDialog investigator={investigator} onLinked={load} />
          )}
        </div>

        {sessions.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground text-sm">
            まだセッションが記録されていません
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map(s => {
              const report = s.play_report
              const result = s.result ? RESULT_LABELS[s.result] : null
              return (
                <div key={s.id} className="flex items-center gap-1">
                  <Link href={`/reports/${s.play_report_id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 rounded-xl bg-card border border-border/40 hover:border-border/70 transition-colors">
                    {/* Cover */}
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-muted/30">
                      {report.cover_image_url ? (
                        <Image src={report.cover_image_url} alt="" width={40} height={40} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <BookOpen className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-1">{report.scenario_name}</p>
                      {report.play_date_start && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <CalendarDays className="w-3 h-3" />
                          {formatDate(report.play_date_start)}
                        </p>
                      )}
                    </div>
                    {/* Result */}
                    {result && (
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${result.style}`}>
                        {result.label}
                      </span>
                    )}
                  </Link>
                  {isOwn && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${report.scenario_name}の紐付けを外す`}
                      title="紐付けを外す"
                      onClick={() => unlinkSession(s)}
                      className="shrink-0 text-muted-foreground"
                    >
                      <Unlink className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
