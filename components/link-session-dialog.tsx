'use client'

import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import type { Investigator, PlayReport } from '@/lib/types'
import { formatDate } from '@/lib/utils'

interface Participation {
  id: string
  play_report_id: string
  character_name: string | null
  play_report: Pick<PlayReport, 'scenario_name' | 'play_date_start'>
}

/** 自分がPLとして参加した記録のうち、まだ探索者を紐付けていないものから選ぶ。 */
export function LinkSessionDialog({ investigator, onLinked }: { investigator: Investigator; onLinked: () => void }) {
  const [open, setOpen] = useState(false)
  const [candidates, setCandidates] = useState<Participation[] | null>(null)
  const [linkingId, setLinkingId] = useState<string | null>(null)

  async function loadCandidates() {
    setCandidates(null)
    const { data, error } = await createClient()
      .from('play_report_participants')
      .select('id, play_report_id, character_name, play_report:play_reports!inner(scenario_name, play_date_start)')
      .eq('user_id', investigator.user_id)
      .eq('role', 'PL')
      .is('investigator_id', null)
    if (error) {
      console.error('[link-session]', error)
      toast.error('セッションを読み込めませんでした')
      setOpen(false)
      return
    }
    // 同じPC名で記録したものを先に、そのなかは新しい順
    const sameName = (p: Participation) => Number(p.character_name?.trim() === investigator.name)
    setCandidates(
      (data as unknown as Participation[]).sort(
        (a, b) =>
          sameName(b) - sameName(a) ||
          b.play_report.play_date_start.localeCompare(a.play_report.play_date_start),
      ),
    )
  }

  async function link(participation: Participation) {
    setLinkingId(participation.id)
    const { error } = await createClient().rpc('link_my_investigator', {
      p_participant_id: participation.id,
      p_investigator_id: investigator.id,
    })
    setLinkingId(null)
    if (error) {
      console.error('[link-session]', error)
      toast.error('紐付けに失敗しました')
      return
    }
    setCandidates((current) => current?.filter((p) => p.id !== participation.id) ?? null)
    toast.success(`「${participation.play_report.scenario_name}」に紐付けました`)
    onLinked()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) loadCandidates()
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 bg-transparent text-xs">
          <Plus className="h-3.5 w-3.5" />
          セッションを紐付ける
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>セッションを紐付ける</DialogTitle>
          <DialogDescription>
            あなたがPLとして参加した記録から選べます。PC名は「{investigator.name}」になります。
          </DialogDescription>
        </DialogHeader>
        {candidates === null ? (
          <Loader2 className="mx-auto my-8 h-5 w-5 animate-spin text-muted-foreground" />
        ) : candidates.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            紐付けられる記録がありません。記録の参加者に、PLとしてあなたのユーザー名を設定してください。
          </p>
        ) : (
          <ul className="max-h-80 space-y-1 overflow-y-auto">
            {candidates.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-accent/40">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.play_report.scenario_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDate(p.play_report.play_date_start)}
                    {p.character_name && ` ・ PC: ${p.character_name}`}
                  </p>
                </div>
                <Button size="sm" variant="outline" className="bg-transparent" disabled={linkingId !== null} onClick={() => link(p)}>
                  {linkingId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : '紐付ける'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
