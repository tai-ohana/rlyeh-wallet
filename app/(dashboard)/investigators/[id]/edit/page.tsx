import { notFound } from 'next/navigation'
import { InvestigatorForm } from '@/components/investigator-form'
import { createClient } from '@/lib/supabase/server'
import type { Investigator } from '@/lib/types'

export default async function EditInvestigatorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data } = await supabase.from('investigators').select('*').eq('id', id).maybeSingle()
  if (!data || data.user_id !== user?.id) notFound()

  return <InvestigatorForm investigator={data as Investigator} />
}
