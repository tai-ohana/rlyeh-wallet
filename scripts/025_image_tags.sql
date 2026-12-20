-- 025: 画像の種類・キャプション・探索者の紐付けと、探索者のギャラリー
--
-- 実行方法: Supabase > SQL Editor に全文を貼り付けて1回実行する。
--   ・途中で失敗した場合は全体が取り消される（BEGIN 〜 COMMIT）
--   ・もう一度実行しても壊れない
--   ・このファイルに対応するアプリを公開する「前」に実行する
-- 前提: 022 と 023 が適用済み

BEGIN;

-- =====================================================================
-- 1. 記録の画像に、キャプションと探索者を付ける
-- =====================================================================
-- investigator_status は探索者の持ち主の判断。画面からは直接変えられない。
--   pending: 承認待ち / approved: 探索者のページに載る / rejected: 載せない
ALTER TABLE public.play_report_images
  ADD COLUMN IF NOT EXISTS caption TEXT,
  ADD COLUMN IF NOT EXISTS investigator_id UUID
    REFERENCES public.investigators(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS investigator_status TEXT;

ALTER TABLE public.play_report_images
  DROP CONSTRAINT IF EXISTS play_report_images_caption_length,
  ADD CONSTRAINT play_report_images_caption_length CHECK (char_length(caption) <= 200),
  DROP CONSTRAINT IF EXISTS play_report_images_status_values,
  ADD CONSTRAINT play_report_images_status_values
    CHECK (investigator_status IN ('pending', 'approved', 'rejected'));

CREATE INDEX IF NOT EXISTS idx_report_images_investigator
  ON public.play_report_images (investigator_id);

CREATE OR REPLACE FUNCTION public.check_image_investigator()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  report_owner UUID;
  investigator_owner UUID;
BEGIN
  IF NEW.investigator_id IS NULL THEN
    NEW.investigator_status := NULL;
    RETURN NEW;
  END IF;

  SELECT i.user_id INTO investigator_owner
  FROM public.investigators i WHERE i.id = NEW.investigator_id;

  -- 紐付けも画像も変わっていないなら、承認の結果を保つ。変えられるのは探索者の持ち主だけ
  IF TG_OP = 'UPDATE'
    AND NEW.investigator_id IS NOT DISTINCT FROM OLD.investigator_id
    AND NEW.image_url IS NOT DISTINCT FROM OLD.image_url
    AND NEW.play_report_id IS NOT DISTINCT FROM OLD.play_report_id
  THEN
    IF investigator_owner IS DISTINCT FROM auth.uid() THEN
      NEW.investigator_status := OLD.investigator_status;
    END IF;
    RETURN NEW;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.play_report_participants p
    WHERE p.play_report_id = NEW.play_report_id AND p.investigator_id = NEW.investigator_id
  ) THEN
    RAISE EXCEPTION 'この記録に参加している探索者だけを紐付けられます';
  END IF;

  SELECT r.user_id INTO report_owner
  FROM public.play_reports r WHERE r.id = NEW.play_report_id;
  NEW.investigator_status :=
    CASE WHEN report_owner = investigator_owner THEN 'approved' ELSE 'pending' END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_image_investigator ON public.play_report_images;
CREATE TRIGGER check_image_investigator
  BEFORE INSERT OR UPDATE ON public.play_report_images
  FOR EACH ROW EXECUTE FUNCTION public.check_image_investigator();

-- 探索者の持ち主に承認を頼む。同じ記録の未読の通知があれば増やさない
CREATE OR REPLACE FUNCTION public.notify_image_tag()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.notifications (user_id, type, from_user_id, play_report_id)
  SELECT i.user_id, 'image_tag', r.user_id, r.id
  FROM public.investigators i, public.play_reports r
  WHERE i.id = NEW.investigator_id AND r.id = NEW.play_report_id
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.user_id = i.user_id AND n.type = 'image_tag'
        AND n.play_report_id = r.id AND NOT n.is_read
    );
  RETURN NULL;
EXCEPTION WHEN check_violation THEN
  -- 通知の種類が制限されていても、画像の保存は止めない
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS notify_image_tag ON public.play_report_images;
CREATE TRIGGER notify_image_tag
  AFTER INSERT OR UPDATE OF investigator_id, image_url ON public.play_report_images
  FOR EACH ROW
  WHEN (NEW.investigator_status = 'pending')
  EXECUTE FUNCTION public.notify_image_tag();

-- 探索者の持ち主が、ギャラリーに載せる・載せないを決める
CREATE OR REPLACE FUNCTION public.respond_image_tag(p_image_id UUID, p_accept BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.play_report_images img
  SET investigator_status = CASE WHEN p_accept THEN 'approved' ELSE 'rejected' END
  FROM public.investigators i
  WHERE img.id = p_image_id AND i.id = img.investigator_id AND i.user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION '自分の探索者の画像だけを変更できます';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.respond_image_tag(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_image_tag(UUID, BOOLEAN) TO authenticated;

-- =====================================================================
-- 2. 探索者に直接追加する画像（キャラシ・立ち絵など）
-- =====================================================================
-- 秘匿を含むことがあるので、初めは本人だけに見える。
CREATE TABLE IF NOT EXISTS public.investigator_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investigator_id UUID NOT NULL REFERENCES public.investigators(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_type TEXT NOT NULL DEFAULT 'other',
  caption TEXT CHECK (char_length(caption) <= 200),
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_investigator_images_investigator
  ON public.investigator_images (investigator_id);

ALTER TABLE public.investigator_images ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS investigator_images_select ON public.investigator_images;
DROP POLICY IF EXISTS investigator_images_write_own ON public.investigator_images;
CREATE POLICY investigator_images_select ON public.investigator_images
  FOR SELECT USING (is_public);
CREATE POLICY investigator_images_write_own ON public.investigator_images
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.investigators i
                 WHERE i.id = investigator_id AND i.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.investigators i
                      WHERE i.id = investigator_id AND i.user_id = auth.uid()));
GRANT SELECT ON public.investigator_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.investigator_images TO authenticated;

-- ウォレット未取得なら、探索者1人につき5枚まで
CREATE OR REPLACE FUNCTION public.check_investigator_image_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.investigators i JOIN public.profiles p ON p.id = i.user_id
    WHERE i.id = NEW.investigator_id AND COALESCE(p.tier, 'free') = 'free'
  ) AND (
    SELECT COUNT(*) FROM public.investigator_images img
    WHERE img.investigator_id = NEW.investigator_id AND img.id <> NEW.id
  ) >= 5 THEN
    RAISE EXCEPTION 'ウォレット未取得の場合、探索者に追加できる画像は5枚までです';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS check_investigator_image_limit ON public.investigator_images;
CREATE TRIGGER check_investigator_image_limit
  BEFORE INSERT OR UPDATE OF investigator_id ON public.investigator_images
  FOR EACH ROW EXECUTE FUNCTION public.check_investigator_image_limit();

-- =====================================================================
-- 3. アップロードした画像の一覧を、他の人から取れないようにする
-- =====================================================================
-- 画像はURLを知っていれば表示できる（公開バケット）。これまでは誰でも全員のファイルの
-- 一覧を取得でき、非公開の記録の画像にもたどり着けた。一覧は本人だけにする。
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd = 'SELECT'
      AND qual LIKE '%''images''%'
  LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY images_list_own ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'images' AND (storage.foldername(name))[1] = auth.uid()::text);

NOTIFY pgrst, 'reload schema';

COMMIT;

-- 確認: 4項目がすべて true なら成功
SELECT
  (SELECT COUNT(*) FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'play_report_images'
     AND column_name IN ('caption', 'investigator_id', 'investigator_status')) = 3
    AS "画像の情報の列",
  EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'check_image_investigator' AND tgenabled = 'O')
    AND to_regprocedure('public.respond_image_tag(uuid,boolean)') IS NOT NULL
    AS "探索者の持ち主の承認",
  (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.investigator_images'::regclass)
    AS "探索者の画像の保護",
  (SELECT COUNT(*) = 1 AND bool_and(policyname = 'images_list_own') FROM pg_policies
   WHERE schemaname = 'storage' AND tablename = 'objects' AND cmd IN ('SELECT', 'ALL')
     AND (qual LIKE '%''images''%' OR qual = 'true'))
    AS "画像の一覧の保護";
