'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

/**
 * 書きかけのまま離れようとしたときに確かめる。
 * - リンク、ブラウザの「戻る」: このダイアログ
 * - 再読み込み、タブを閉じる: ブラウザ標準の確認
 *
 * values は入力内容。最初に触るまでの値を「元の状態」とみなす。
 * 「戻る」を受け止めるために履歴を1つ足すので、保存後の移動には router.replace を使うこと。
 */
export function UnsavedChangesGuard({ values, enabled }: { values: unknown; enabled: boolean }) {
  const router = useRouter()
  const snapshot = JSON.stringify(values)
  const [leavingTo, setLeavingTo] = useState<string | 'back' | null>(null)
  const baseline = useRef(snapshot)
  const touched = useRef(false)
  const dirty = useRef(false)
  const hasExtraEntry = useRef(false)

  useEffect(() => {
    if (!touched.current) baseline.current = snapshot
    dirty.current = enabled && baseline.current !== snapshot
    if (dirty.current && !hasExtraEntry.current) {
      window.history.pushState(window.history.state, '', window.location.href)
      hasExtraEntry.current = true
    }
  }, [snapshot, enabled])

  useEffect(() => {
    const touch = () => {
      touched.current = true
    }
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault()
    }
    const click = (e: MouseEvent) => {
      if (!dirty.current || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
      const url = new URL(link.href, window.location.href)
      // 外のサイトへは beforeunload が確かめる
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return
      e.preventDefault()
      e.stopPropagation()
      setLeavingTo(url.pathname + url.search + url.hash)
    }
    const popState = () => {
      if (!hasExtraEntry.current) return
      hasExtraEntry.current = false
      if (dirty.current) setLeavingTo('back')
      else window.history.back()
    }

    // 画面側の処理より先に受け取る
    window.addEventListener('pointerdown', touch, true)
    window.addEventListener('keydown', touch, true)
    window.addEventListener('click', click, true)
    window.addEventListener('beforeunload', beforeUnload)
    window.addEventListener('popstate', popState)
    return () => {
      window.removeEventListener('pointerdown', touch, true)
      window.removeEventListener('keydown', touch, true)
      window.removeEventListener('click', click, true)
      window.removeEventListener('beforeunload', beforeUnload)
      window.removeEventListener('popstate', popState)
    }
  }, [])

  function stay() {
    setLeavingTo(null)
    if (dirty.current && !hasExtraEntry.current) {
      window.history.pushState(window.history.state, '', window.location.href)
      hasExtraEntry.current = true
    }
  }

  function leave() {
    const to = leavingTo
    dirty.current = false
    setLeavingTo(null)
    if (to === 'back') window.history.back()
    else if (to) router.replace(to)
  }

  return (
    <AlertDialog open={leavingTo !== null} onOpenChange={(open) => !open && dirty.current && stay()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>書きかけの内容があります</AlertDialogTitle>
          <AlertDialogDescription>このページを離れると、保存していない内容は消えます。</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>続けて書く</AlertDialogCancel>
          <AlertDialogAction
            onClick={leave}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            破棄して離れる
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
