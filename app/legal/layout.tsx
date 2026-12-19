import Link from 'next/link'
import Image from 'next/image'

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b px-6 py-4">
        <Link href="/" className="flex items-center gap-2 w-fit">
          <Image src="/logo.png" alt="R'lyeh Wallet" width={28} height={28} />
          <span className="font-semibold text-sm">R'lyeh Wallet</span>
        </Link>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12">
        {children}
      </main>
      <footer className="border-t px-6 py-6 text-center text-xs text-muted-foreground">
        <div className="flex justify-center gap-6">
          <Link href="/legal/terms" className="hover:underline">利用規約</Link>
          <Link href="/legal/privacy" className="hover:underline">プライバシーポリシー</Link>
          <Link href="/contact" className="hover:underline">お問い合わせ</Link>
        </div>
      </footer>
    </div>
  )
}
