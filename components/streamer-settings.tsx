'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Copy, ExternalLink, ImageIcon, Link2, Loader2, Palette, Save } from 'lucide-react'
import { toast } from 'sonner'
import { CustomThemeEditor } from '@/components/custom-theme-editor'
import { ImageUpload } from '@/components/image-upload'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { type CustomTheme, parseCustomTheme } from '@/lib/custom-theme'
import { SLUG_HELP, isValidSlug } from '@/lib/streamer-page'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'

function deleteFile(url: string) {
  return fetch('/api/upload/delete', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  }).catch(() => {})
}

/** 配信者プランの人だけに出す、プロフィールページの見た目と URL の設定 */
export function StreamerSettings({
  profile,
  onSaved,
}: {
  profile: Profile
  onSaved: (changes: Partial<Profile>) => void
}) {
  const [slug, setSlug] = useState(profile.custom_url_slug ?? '')
  const [headerImageUrl, setHeaderImageUrl] = useState(profile.header_image_url)
  const [miniCharacterUrl, setMiniCharacterUrl] = useState(profile.mini_character_url)
  const [theme, setTheme] = useState<CustomTheme | null>(() => parseCustomTheme(profile.custom_theme))
  const [saving, setSaving] = useState(false)

  const slugError = slug !== '' && !isValidSlug(slug)
  const savedPath = profile.custom_url_slug ? `/u/${profile.custom_url_slug}` : `/user/${profile.username}`

  async function handleSave() {
    if (slugError) {
      toast.error('カスタムURLの形式を確認してください')
      return
    }
    if (theme && !parseCustomTheme(theme)) {
      toast.error('カラーテーマの色を確認してください')
      return
    }

    setSaving(true)
    const changes = {
      custom_url_slug: slug || null,
      header_image_url: headerImageUrl,
      mini_character_url: miniCharacterUrl,
      custom_theme: theme as Record<string, string> | null,
    }
    const { error } = await createClient()
      .from('profiles')
      .update({ ...changes, updated_at: new Date().toISOString() })
      .eq('id', profile.id)
    setSaving(false)

    if (error) {
      toast.error(
        error.code === '23505'
          ? 'このカスタムURLは既に使用されています'
          : error.code === '42501'
            ? '配信者プランが有効でないため保存できません'
            : '保存に失敗しました',
      )
      return
    }

    // 使わなくなった画像は、保存できてから消す
    if (profile.header_image_url && profile.header_image_url !== headerImageUrl) deleteFile(profile.header_image_url)
    if (profile.mini_character_url && profile.mini_character_url !== miniCharacterUrl) deleteFile(profile.mini_character_url)

    onSaved(changes)
    toast.success('配信者ページを更新しました')
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${savedPath}`)
      toast.success('URLをコピーしました')
    } catch {
      toast.error('コピーできませんでした')
    }
  }

  return (
    <div className="space-y-6">
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="w-5 h-5" />
            カスタムURL
          </CardTitle>
          <CardDescription>概要欄やSNSに載せられる、あなた専用のURL</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="custom-url">カスタムURL</Label>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm text-muted-foreground">rlyehwallet.com/u/</span>
              <Input
                id="custom-url"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder="your-name"
                maxLength={30}
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={slugError}
                aria-describedby="custom-url-help"
                className="max-w-xs"
                disabled={saving}
              />
            </div>
            <p id="custom-url-help" className={slugError ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
              {SLUG_HELP}。変更すると、前のURLは使えなくなります。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={savedPath}>
                <ExternalLink className="w-4 h-4" />
                自分のページを見る
              </Link>
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={copyUrl}>
              <Copy className="w-4 h-4" />
              URLをコピー
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            ヘッダーとミニキャラ
          </CardTitle>
          <CardDescription>プロフィールページの上部に表示する画像</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>ヘッダー画像</Label>
            <ImageUpload
              value={headerImageUrl}
              onChange={setHeaderImageUrl}
              disabled={saving}
              aspectRatio="banner"
              keepFileOnRemove
            />
            <p className="text-xs text-muted-foreground">推奨サイズは1500×500px。端は画面の幅によって切れることがあります。</p>
          </div>
          <Separator />
          <div className="space-y-2">
            <Label>ミニキャラ</Label>
            <ImageUpload
              value={miniCharacterUrl}
              onChange={setMiniCharacterUrl}
              disabled={saving}
              className="w-40"
              aspectRatio="square"
              fit="contain"
              keepFileOnRemove
            />
            <p className="text-xs text-muted-foreground">背景が透明なPNGがおすすめ。ヘッダーの右下に立ちます。</p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5" />
            カラーテーマ
          </CardTitle>
          <CardDescription>あなたのプロフィールページを見る全員に、この配色で表示されます</CardDescription>
        </CardHeader>
        <CardContent>
          <CustomThemeEditor value={theme} onChange={setTheme} disabled={saving} />
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving} className="gap-2">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        配信者ページを保存
      </Button>
    </div>
  )
}
