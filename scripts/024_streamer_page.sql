-- 024: 配信者ページ（ヘッダー画像・ミニキャラ・カラーテーマ・カスタムURL）と YouTube 動画の保護
--
-- 実行方法: Supabase > SQL Editor に全文を貼り付けて1回実行する。
--   ・途中で失敗した場合は全体が取り消される（BEGIN 〜 COMMIT）
--   ・もう一度実行しても壊れない
--   ・このファイルに対応するアプリを公開する「前」に実行する
--
-- 前提: 022 と 023 を適用済みであること

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS custom_url_slug TEXT,
  ADD COLUMN IF NOT EXISTS header_image_url TEXT,
  ADD COLUMN IF NOT EXISTS mini_character_url TEXT,
  ADD COLUMN IF NOT EXISTS custom_theme JSONB;

-- 大文字・小文字が違うだけの URL も同じものとして扱う
CREATE UNIQUE INDEX IF NOT EXISTS profiles_custom_url_slug_lower_key
  ON public.profiles (lower(custom_url_slug));

-- =====================================================================
-- 1. 配信者ページの項目は、有効な配信者プランの人だけが設定できる
-- =====================================================================
-- 利用者（anon / authenticated）からの変更だけを確かめる。
-- プランが切れた人も、設定を消すことはできる（残っている設定は画面に出ない）。
CREATE OR REPLACE FUNCTION public.protect_streamer_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  is_streamer_now BOOLEAN;
  is_new BOOLEAN := TG_OP = 'INSERT';
BEGIN
  IF current_user NOT IN ('anon', 'authenticated') THEN
    RETURN NEW;
  END IF;

  NEW.custom_url_slug := NULLIF(lower(btrim(NEW.custom_url_slug)), '');
  is_streamer_now := NEW.tier = 'streamer'
    AND (NEW.tier_expires_at IS NULL OR NEW.tier_expires_at > now());

  IF is_streamer_now IS NOT TRUE AND (
    (NEW.custom_url_slug IS NOT NULL AND (is_new OR NEW.custom_url_slug IS DISTINCT FROM OLD.custom_url_slug))
    OR (NEW.header_image_url IS NOT NULL AND (is_new OR NEW.header_image_url IS DISTINCT FROM OLD.header_image_url))
    OR (NEW.mini_character_url IS NOT NULL AND (is_new OR NEW.mini_character_url IS DISTINCT FROM OLD.mini_character_url))
    OR (NEW.custom_theme IS NOT NULL AND (is_new OR NEW.custom_theme IS DISTINCT FROM OLD.custom_theme))
  ) THEN
    RAISE EXCEPTION '配信者プランの機能です' USING ERRCODE = '42501';
  END IF;

  IF NEW.custom_url_slug IS NOT NULL
     AND (is_new OR NEW.custom_url_slug IS DISTINCT FROM OLD.custom_url_slug)
     AND (length(NEW.custom_url_slug) NOT BETWEEN 3 AND 30
          OR NEW.custom_url_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$')
  THEN
    RAISE EXCEPTION 'カスタムURLの形式が正しくありません' USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

-- 名前順に動くので、プランの列を守る protect_billing_columns のあとに実行される
DROP TRIGGER IF EXISTS protect_streamer_columns ON public.profiles;
CREATE TRIGGER protect_streamer_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_streamer_columns();

-- =====================================================================
-- 2. YouTube 動画を追加できるのは、記録の作成者で、有効な配信者プランの人だけ
-- =====================================================================
-- 閲覧（022 で設定）と削除はそのまま。プランが切れても、追加済みの動画は残る。
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'youtube_links' AND cmd IN ('INSERT', 'UPDATE', 'ALL')
  LOOP
    EXECUTE format('DROP POLICY %I ON public.youtube_links', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY youtube_links_insert_streamer ON public.youtube_links
  FOR INSERT WITH CHECK (
    youtube_url ~ '^https://((www|m|music)\.)?(youtube\.com|youtu\.be)/'
    AND EXISTS (
      SELECT 1
      FROM public.play_reports r
      JOIN public.profiles p ON p.id = r.user_id
      WHERE r.id = play_report_id
        AND r.user_id = auth.uid()
        AND p.tier = 'streamer'
        AND (p.tier_expires_at IS NULL OR p.tier_expires_at > now())
    )
  );

DROP POLICY IF EXISTS youtube_links_delete ON public.youtube_links;
CREATE POLICY youtube_links_delete ON public.youtube_links
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.play_reports r WHERE r.id = play_report_id AND r.user_id = auth.uid())
  );

NOTIFY pgrst, 'reload schema';

COMMIT;

-- 確認: 3項目がすべて true なら成功
SELECT
  EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public'
          AND indexname = 'profiles_custom_url_slug_lower_key') AS "カスタムURLの重複防止",
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'protect_streamer_columns'
          AND tgrelid = 'public.profiles'::regclass AND tgenabled <> 'D') AS "配信者の設定の保護",
  (SELECT count(*) = 1 AND bool_and(policyname = 'youtube_links_insert_streamer')
   FROM pg_policies WHERE schemaname = 'public' AND tablename = 'youtube_links'
     AND cmd IN ('INSERT', 'UPDATE', 'ALL')) AS "YouTubeの保護";
