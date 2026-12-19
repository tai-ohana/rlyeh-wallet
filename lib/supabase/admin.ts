import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let admin: SupabaseClient | null = null

/** RLS を通らないサーバー専用クライアント。プラン・決済の列はこれでしか更新できない。 */
export function getSupabaseAdmin() {
  // 環境変数がないビルド時に失敗しないよう、使うときに作る
  admin ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
  return admin
}
