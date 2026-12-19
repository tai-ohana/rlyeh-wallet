-- 022: ウォレットの無料取得・公開範囲の保護・シナリオ集計・タグとリンクの保存の修正
--
-- 実行方法: Supabase > SQL Editor に全文を貼り付けて1回実行する。
--   ・途中で失敗した場合は全体が取り消される（BEGIN 〜 COMMIT）
--   ・もう一度実行しても壊れない
--   ・このファイルに対応するアプリを公開する「前」に実行する
--
-- 前提: 017 と 019 は適用しないこと（tier に 'pro' が入れられなくなる／存在しない列を参照する）

BEGIN;

-- =====================================================================
-- 1. プラン・決済の列を本人が書き換えられないようにする
-- =====================================================================
-- アプリの利用者（anon / authenticated）からの変更だけを止める。
-- Stripe Webhook（service_role）、SQL Editor、下の acquire_wallet() は通る。
CREATE OR REPLACE FUNCTION public.protect_billing_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.tier := 'free';
    NEW.is_pro := FALSE;
    NEW.is_streamer := FALSE;
    NEW.former_tier := NULL;
    NEW.tier_started_at := NULL;
    NEW.tier_expires_at := NULL;
    NEW.stripe_customer_id := NULL;
    NEW.stripe_subscription_id := NULL;
    RETURN NEW;
  END IF;

  IF (NEW.tier, NEW.is_pro, NEW.is_streamer, NEW.former_tier,
      NEW.tier_started_at, NEW.tier_expires_at,
      NEW.stripe_customer_id, NEW.stripe_subscription_id)
     IS DISTINCT FROM
     (OLD.tier, OLD.is_pro, OLD.is_streamer, OLD.former_tier,
      OLD.tier_started_at, OLD.tier_expires_at,
      OLD.stripe_customer_id, OLD.stripe_subscription_id)
  THEN
    RAISE EXCEPTION 'プランの情報は直接変更できません' USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_billing_columns ON public.profiles;
CREATE TRIGGER protect_billing_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_billing_columns();

-- =====================================================================
-- 2. ウォレットの無料取得
-- =====================================================================
-- 無料ユーザーを 'pro'（＝ウォレット所有者）にする。配信者はそのまま。
CREATE OR REPLACE FUNCTION public.acquire_wallet()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  result_tier TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'ログインが必要です' USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
  SET tier = 'pro',
      is_pro = TRUE,
      former_tier = NULL,
      tier_started_at = NOW(),
      tier_expires_at = NULL
  WHERE id = auth.uid()
    AND COALESCE(tier, 'free') = 'free';

  SELECT tier INTO result_tier FROM public.profiles WHERE id = auth.uid();
  IF result_tier IS NULL THEN
    RAISE EXCEPTION 'プロフィールが見つかりません';
  END IF;
  RETURN result_tier;
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_wallet() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acquire_wallet() TO authenticated;

-- =====================================================================
-- 3. 記録の公開範囲をデータベース側で守る
-- =====================================================================
-- 読める範囲は次のとおり。
--   公開          : 誰でも
--   フォロワーのみ : 本人・フォロワー・参加者として登録された人
--   非公開        : 本人のみ

-- 参加者かどうか（ポリシー同士の循環参照を避けるため関数にする）
CREATE OR REPLACE FUNCTION public.is_report_participant(report_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.play_report_participants p
    WHERE p.play_report_id = report_id AND p.user_id = auth.uid()
  );
$$;

-- 既存の閲覧ポリシーを名前によらず外して、入れ直す
DO $$
DECLARE
  t TEXT;
  pol RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'play_reports', 'play_report_participants', 'play_report_links',
    'play_report_images', 'report_tags', 'youtube_links'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    FOR pol IN
      SELECT policyname FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t AND cmd = 'SELECT'
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', pol.policyname, t);
    END LOOP;

    -- 子テーブルは「元の記録が見える人だけ」。play_reports のポリシーがそのまま効く
    IF t <> 'play_reports' THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT USING (
           EXISTS (SELECT 1 FROM public.play_reports r WHERE r.id = play_report_id))',
        t || '_select_visible', t);
    END IF;
  END LOOP;
END $$;

CREATE POLICY play_reports_select_visible ON public.play_reports
  FOR SELECT USING (
    privacy_setting = 'public'
    OR user_id = auth.uid()
    OR (
      privacy_setting = 'followers'
      AND (
        EXISTS (
          SELECT 1 FROM public.follows f
          WHERE f.follower_id = auth.uid() AND f.following_id = play_reports.user_id
        )
        OR public.is_report_participant(id)
      )
    )
  );

-- =====================================================================
-- 4. プライベートノートを本人しか読めない別テーブルへ移す
-- =====================================================================
-- 記録の公開範囲とは別に、ノートは常に本人だけが読めるようにする。
CREATE TABLE IF NOT EXISTS public.play_report_private_notes (
  play_report_id UUID NOT NULL REFERENCES public.play_reports(id)
    ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (play_report_id, user_id)
);

-- user_id には外部キーを付けない。付けると play_reports と profiles の関係が2通りになり、
-- API が記録の作成者を読み込めなくなる。記録が消えればノートも消えるので、なくても残らない。
ALTER TABLE public.play_report_private_notes
  DROP CONSTRAINT IF EXISTS play_report_private_notes_user_id_fkey;

ALTER TABLE public.play_report_private_notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS private_notes_own ON public.play_report_private_notes;
CREATE POLICY private_notes_own ON public.play_report_private_notes
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON public.play_report_private_notes FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.play_report_private_notes TO authenticated, service_role;

-- 旧アプリが元の列へ書いても、ノートを別テーブルへ移して元の列には残さない
CREATE OR REPLACE FUNCTION public.move_private_notes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NULLIF(NEW.private_notes, '') IS NOT NULL THEN
    INSERT INTO public.play_report_private_notes (play_report_id, user_id, content)
    VALUES (NEW.id, NEW.user_id, NEW.private_notes)
    ON CONFLICT (play_report_id, user_id)
    DO UPDATE SET content = EXCLUDED.content, updated_at = NOW();
  END IF;
  NEW.private_notes := NULL;
  RETURN NEW;
END;
$$;

-- 既存のノートを移す（文字数制限などのトリガーに止められないよう、この間だけ切る）
INSERT INTO public.play_report_private_notes (play_report_id, user_id, content)
SELECT id, user_id, private_notes
FROM public.play_reports
WHERE NULLIF(private_notes, '') IS NOT NULL
ON CONFLICT (play_report_id, user_id) DO NOTHING;

-- 外部キー（DEFERRED）の確認を済ませてから ALTER TABLE する
SET CONSTRAINTS ALL IMMEDIATE;

ALTER TABLE public.play_reports DISABLE TRIGGER USER;
UPDATE public.play_reports SET private_notes = NULL WHERE private_notes IS NOT NULL;
ALTER TABLE public.play_reports ENABLE TRIGGER USER;

DROP TRIGGER IF EXISTS move_private_notes ON public.play_reports;
CREATE TRIGGER move_private_notes
  BEFORE INSERT OR UPDATE ON public.play_reports
  FOR EACH ROW
  WHEN (NEW.private_notes IS NOT NULL)
  EXECUTE FUNCTION public.move_private_notes();

-- =====================================================================
-- 5. 共有コード（3で閲覧を絞ったため、コードを知っている人の入口を用意する）
-- =====================================================================
CREATE OR REPLACE FUNCTION public.find_report_by_share_code(code TEXT)
RETURNS TABLE (
  id UUID,
  scenario_name TEXT,
  scenario_author TEXT,
  play_date_start TIMESTAMPTZ,
  username TEXT,
  display_name TEXT,
  avatar_url TEXT,
  can_view BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.id, r.scenario_name, r.scenario_author, r.play_date_start::TIMESTAMPTZ,
         p.username, p.display_name, p.avatar_url,
         r.privacy_setting = 'public'
           OR r.user_id = auth.uid()
           OR public.is_report_participant(r.id)
           OR EXISTS (
             SELECT 1 FROM public.follows f
             WHERE f.follower_id = auth.uid() AND f.following_id = r.user_id
           )
  FROM public.play_reports r
  JOIN public.profiles p ON p.id = r.user_id
  WHERE auth.uid() IS NOT NULL
    AND r.share_code = UPPER(TRIM(code))
    AND (r.privacy_setting <> 'private' OR r.user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.join_report_by_share_code(
  code TEXT,
  p_role TEXT,
  p_character_name TEXT DEFAULT NULL,
  p_handout TEXT DEFAULT NULL,
  p_result TEXT DEFAULT NULL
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
    (play_report_id, user_id, username, role, character_name, handout, result)
  VALUES (
    target, auth.uid(), my_username, p_role,
    CASE WHEN p_role = 'PL' THEN NULLIF(p_character_name, '') END,
    CASE WHEN p_role = 'PL' THEN NULLIF(p_handout, '') END,
    CASE WHEN p_role = 'PL' THEN NULLIF(p_result, '') END
  );
  RETURN target;
END;
$$;

REVOKE ALL ON FUNCTION public.find_report_by_share_code(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.join_report_by_share_code(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.find_report_by_share_code(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_report_by_share_code(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- =====================================================================
-- 6. シナリオ集計: 生還率を参加者の結果から計算する
-- =====================================================================
-- 以前は play_reports.result を数えていたが、入力画面がこの列を保存しないため、ほぼ 0% になっていた。
-- 分母は結果が「生還」か「ロスト」のPL。該当者がいなければ NULL（画面では「—」）。
-- 列の名前・順番・型は 021 と同じ。プレイ時間の単位は「時間」。
CREATE OR REPLACE VIEW public.scenario_stats AS
SELECT
  pr.scenario_name,
  MAX(pr.scenario_author)                      AS scenario_author,
  COUNT(pr.id)                                 AS total_sessions,
  COUNT(DISTINCT pr.user_id)                   AS unique_reporters,
  ROUND(AVG(pr.play_duration)::numeric, 1)     AS avg_duration,
  COALESCE(SUM(pr.play_duration), 0)           AS total_duration,
  (
    SELECT ROUND(
      COUNT(*) FILTER (WHERE pp.result = 'survive')::numeric
        / NULLIF(COUNT(*), 0) * 100, 1)
    FROM public.play_report_participants pp
    JOIN public.play_reports r2 ON r2.id = pp.play_report_id
    WHERE r2.scenario_name = pr.scenario_name
      AND r2.privacy_setting = 'public'
      AND pp.role = 'PL'
      AND pp.result IN ('survive', 'lost', 'dead', 'insane')
  )                                            AS success_rate,
  MIN(pr.play_date_start)                      AS first_played_at,
  MAX(pr.play_date_start)                      AS last_played_at,
  (
    SELECT cover_image_url FROM public.play_reports
    WHERE scenario_name = pr.scenario_name
      AND privacy_setting = 'public'
      AND cover_image_url IS NOT NULL
    ORDER BY play_date_start DESC
    LIMIT 1
  )                                            AS cover_image_url
FROM public.play_reports pr
WHERE pr.privacy_setting = 'public'
  AND pr.scenario_name IS NOT NULL
  AND pr.scenario_name != ''
GROUP BY pr.scenario_name;

-- =====================================================================
-- 7. タグと関連リンクを保存できるようにする
-- =====================================================================
-- 本番のテーブルに、アプリが使う列がなかったため、どちらも保存に失敗していた。
ALTER TABLE public.play_report_links ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0;

ALTER TABLE public.report_tags
  ADD COLUMN IF NOT EXISTS tag_name TEXT,
  ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0;

-- 旧設計では custom_tags を tag_id で参照していた。名前を写し、tag_id は必須でなくする
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'report_tags' AND column_name = 'tag_id'
  ) THEN
    ALTER TABLE public.report_tags ALTER COLUMN tag_id DROP NOT NULL;
    UPDATE public.report_tags rt SET tag_name = ct.name
    FROM public.custom_tags ct
    WHERE ct.id = rt.tag_id AND rt.tag_name IS NULL;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS report_tags_report_name_key
  ON public.report_tags (play_report_id, tag_name);
CREATE INDEX IF NOT EXISTS idx_report_tags_tag_name ON public.report_tags (tag_name);

DROP POLICY IF EXISTS report_tags_manage_own ON public.report_tags;
CREATE POLICY report_tags_manage_own ON public.report_tags
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.play_reports r
                 WHERE r.id = play_report_id AND r.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.play_reports r
                      WHERE r.id = play_report_id AND r.user_id = auth.uid()));

-- Supabase の API に新しい関数とテーブルを認識させる
NOTIFY pgrst, 'reload schema';

COMMIT;

-- =====================================================================
-- 確認: すべて true なら成功
-- =====================================================================
SELECT
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'protect_billing_columns' AND tgenabled = 'O')
    AS "プラン列の保護",
  to_regprocedure('public.acquire_wallet()') IS NOT NULL
    AS "ウォレット取得",
  NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('play_reports', 'play_report_participants', 'play_report_links',
                        'play_report_images', 'report_tags', 'youtube_links')
      AND cmd IN ('SELECT', 'ALL') AND qual = 'true'
  ) AS "公開範囲の保護",
  NOT EXISTS (SELECT 1 FROM public.play_reports WHERE private_notes IS NOT NULL)
    AS "プライベートノートの移動",
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = 'public'
     AND (table_name, column_name) IN (('report_tags', 'tag_name'), ('play_report_links', 'sort_order'))) = 2
    AS "タグとリンクの列";
