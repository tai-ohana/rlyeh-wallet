'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CheckCircle2 } from 'lucide-react'

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = e.currentTarget
    const data = new FormData(form)

    await fetch('https://formspree.io/f/mrejzolp', {
      method: 'POST',
      body: data,
      headers: { Accept: 'application/json' },
    })

    setLoading(false)
    setSubmitted(true)
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b px-6 py-4">
        <Link href="/" className="flex items-center gap-2 w-fit">
          <Image src="/logo.png" alt="R'lyeh Wallet" width={28} height={28} />
          <span className="font-semibold text-sm">R'lyeh Wallet</span>
        </Link>
      </header>

      <main className="max-w-xl mx-auto px-6 py-12">
        <h1 className="text-2xl font-bold mb-2">お問い合わせ</h1>
        <p className="text-sm text-muted-foreground mb-8">
          バグ報告・機能要望・その他ご不明な点はこちらからご連絡ください。
          通常2〜3営業日以内にご返信します。
        </p>

        {submitted ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500" />
            <p className="font-semibold">送信しました！</p>
            <p className="text-sm text-muted-foreground">お問い合わせありがとうございます。2〜3営業日以内にご返信します。</p>
            <Button variant="outline" asChild className="mt-4">
              <Link href="/dashboard">ダッシュボードへ戻る</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="email">メールアドレス</Label>
              <Input id="email" name="email" type="email" required placeholder="your@email.com" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category">カテゴリ</Label>
              <Select name="category" required>
                <SelectTrigger id="category">
                  <SelectValue placeholder="選択してください" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bug">バグ・不具合報告</SelectItem>
                  <SelectItem value="feature">機能要望</SelectItem>
                  <SelectItem value="account">アカウント・ログイン</SelectItem>
                  <SelectItem value="billing">課金・サブスクリプション</SelectItem>
                  <SelectItem value="privacy">個人情報・プライバシー</SelectItem>
                  <SelectItem value="other">その他</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="message">お問い合わせ内容</Label>
              <Textarea
                id="message"
                name="message"
                required
                rows={6}
                placeholder="詳細をご記入ください..."
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? '送信中...' : '送信する'}
            </Button>
          </form>
        )}
      </main>

      <footer className="border-t px-6 py-6 text-center text-xs text-muted-foreground">
        <div className="flex justify-center gap-6">
          <Link href="/legal/terms" className="hover:underline">利用規約</Link>
          <Link href="/legal/privacy" className="hover:underline">プライバシーポリシー</Link>
        </div>
      </footer>
    </div>
  )
}
