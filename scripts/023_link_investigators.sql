-- 023: 記録の参加者に探索者（PC）を紐付ける
--
-- 実行方法: Supabase > SQL Editor に全文を貼り付けて1回実行する。
--   ・途中で失敗した場合は全体が取り消される（BEGIN 〜 COMMIT）
--   ・もう一度実行しても壊れない
--   ・このファイルに対応するアプリを公開する「前」に実行する
-- 前提: 020 と 022 が適用済み

BEGIN;

-- =====================================================================
-- 1. 参加者 → 探索者
-- =====================================================================
-- 探索者を削除しても記録は残り、PC名は文字として残る。
ALTER TABLE public.play_report_participants
  ADD COLUMN IF NOT EXISTS investigator_id UUID
    REFERENCES public.investigators(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_participants_investigator
  ON public.play_report_participants (investigator_id);
CREATE INDEX IF NOT EXISTS idx_participants_user
  ON public.play_report_participants (user_id);

-- 紐付けられるのは、その参加者本人の探索者だけ。PC名は探索者の名前にそろえる
CREATE OR REPLACE FUNCTION public.check_participant_investigator()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  owner_id UUID;
  investigator_name TEXT;
BEGIN
  -- 退会で user_id が外れたときや、KPに変えたときは紐付けも外す
  IF NEW.user_id IS NULL OR NEW.role <> 'PL' THEN
    NEW.investigator_id := NULL;
    RETURN NEW;
  END IF;

  SELECT i.user_id, i.name INTO owner_id, investigator_name
  FROM public.investigators i WHERE i.id = NEW.investigator_id;

  IF owner_id IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION '参加者本人の探索者だけを紐付けられます';
  END IF;
  NEW.character_name := investigator_name;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_participant_investigator ON public.play_report_participants;
CREATE TRIGGER check_participant_investigator
  BEFORE INSERT OR UPDATE OF investigator_id, user_id, role, character_name
  ON public.play_report_participants
  FOR EACH ROW
  WHEN (NEW.investigator_id IS NOT NULL)
  EXECUTE FUNCTION public.check_participant_investigator();

-- 探索者の名前を変えたら、記録のPC名もそろえる（他の人の記録も含むため DEFINER）
CREATE OR REPLACE FUNCTION public.sync_investigator_name()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.play_report_participants
  SET character_name = NEW.name
  WHERE investigator_id = NEW.id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS sync_investigator_name ON public.investigators;
CREATE TRIGGER sync_investigator_name
  AFTER UPDATE OF name ON public.investigators
  FOR EACH ROW
  WHEN (OLD.name IS DISTINCT FROM NEW.name)
  EXECUTE FUNCTION public.sync_investigator_name();

-- =====================================================================
-- 2. 自分が参加した記録に、自分の探索者を紐付ける・外す
-- =====================================================================
-- 参加者の行を直接変更できるのは記録の作成者だけなので、本人用の入口を用意する。
-- p_investigator_id を NULL にすると外れる。
CREATE OR REPLACE FUNCTION public.link_my_investigator(
  p_participant_id UUID,
  p_investigator_id UUID DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.play_report_participants
  SET investigator_id = p_investigator_id
  WHERE id = p_participant_id AND user_id = auth.uid() AND role = 'PL';
  IF NOT FOUND THEN
    RAISE EXCEPTION '自分がPLとして参加した記録だけを変更できます';
  END IF;
END;
$$;

-- =====================================================================
-- 3. 共有コードでの参加時に、探索者も指定できるようにする
-- =====================================================================
-- 引数を増やすため、022 の関数と置き換える。前のアプリからの呼び出しもそのまま動く。
DROP FUNCTION IF EXISTS public.join_report_by_share_code(TEXT, TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.join_report_by_share_code(
  code TEXT,
  p_role TEXT,
  p_character_name TEXT DEFAULT NULL,
  p_handout TEXT DEFAULT NULL,
  p_result TEXT DEFAULT NULL,
  p_investigator_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target UUID;
  my_username TEXT;
BEGIN
  SELECT f.id INTO target FROM public.find_report_by_share_code(code) f;
  IF target IS NULL THEN
    RAISE EXCEPTION '共有コードが見つかりませんでした';
  END IF;
  IF public.is_report_participant(target) THEN
    RAISE EXCEPTION '既にこのセッションに参加しています' USING ERRCODE = '23505';
  END IF;

  SELECT p.username INTO my_username FROM public.profiles p WHERE p.id = auth.uid();
  INSERT INTO public.play_report_participants
    (play_report_id, user_id, username, role, character_name, handout, result, investigator_id)
  VALUES (
    -- 先頭の @ は、登録ユーザーの参加者であることを表す
    target, auth.uid(), '@' || my_username, p_role,
    CASE WHEN p_role = 'PL' THEN NULLIF(p_character_name, '') END,
    CASE WHEN p_role = 'PL' THEN NULLIF(p_handout, '') END,
    CASE WHEN p_role = 'PL' THEN NULLIF(p_result, '') END,
    CASE WHEN p_role = 'PL' THEN p_investigator_id END
  );
  RETURN target;
END;
$$;

REVOKE ALL ON FUNCTION public.link_my_investigator(UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.join_report_by_share_code(TEXT, TEXT, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_my_investigator(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_report_by_share_code(TEXT, TEXT, TEXT, TEXT, TEXT, UUID) TO authenticated;

-- =====================================================================
-- 4. 探索者の権限: 誰でも見られる・変更は本人だけ（020 と同じ内容を入れ直す）
-- =====================================================================
ALTER TABLE public.investigators ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS investigators_select_public ON public.investigators;
DROP POLICY IF EXISTS investigators_insert_own ON public.investigators;
DROP POLICY IF EXISTS investigators_update_own ON public.investigators;
DROP POLICY IF EXISTS investigators_delete_own ON public.investigators;
CREATE POLICY investigators_select_public ON public.investigators
  FOR SELECT USING (true);
CREATE POLICY investigators_insert_own ON public.investigators
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY investigators_update_own ON public.investigators
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY investigators_delete_own ON public.investigators
  FOR DELETE TO authenticated USING (user_id = auth.uid());

NOTIFY pgrst, 'reload schema';

COMMIT;

-- =====================================================================
-- 確認: すべて true なら成功
-- =====================================================================
SELECT
  EXISTS (SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'play_report_participants'
            AND column_name = 'investigator_id')
    AS "探索者の列",
  (SELECT COUNT(*) FROM pg_trigger
   WHERE tgname IN ('check_participant_investigator', 'sync_investigator_name')
     AND tgenabled = 'O') = 2
    AS "紐付けの保護",
  to_regprocedure('public.link_my_investigator(uuid,uuid)') IS NOT NULL
    AS "本人による紐付け",
  -- 2つの表を結ぶ表が新しくできると、API が記録の作成者を読み込めなくなる
  NOT EXISTS (
    SELECT 1 FROM pg_constraint fk
    JOIN pg_constraint pk ON pk.conrelid = fk.conrelid AND pk.contype = 'p' AND fk.conkey <@ pk.conkey
    WHERE fk.contype = 'f' AND fk.connamespace = 'public'::regnamespace
      AND fk.confrelid IN ('public.play_reports'::regclass, 'public.profiles'::regclass)
    GROUP BY fk.conrelid HAVING COUNT(DISTINCT fk.confrelid) > 1
  ) AS "作成者の読み込み";
