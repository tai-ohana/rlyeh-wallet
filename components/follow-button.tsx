'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, UserCheck, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { getProfileLimits } from '@/lib/tier-limits'

/** 配信者をフォロー・解除するボタン。自分自身には出さず、未ログインならログイン画面へ移る */
export function FollowButton({ userId }: { userId: string }) {
  const router = useRouter()
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [isFollowing, setIsFollowing] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setCurrentUserId(user?.id ?? null)

      if (user && user.id !== userId) {
        const { data } = await supabase
          .from('follows')
          .select('id')
          .eq('follower_id', user.id)
          .eq('following_id', userId)
          .maybeSingle()
        setIsFollowing(!!data)
      }
      setLoading(false)
    }

    load()
  }, [userId])

  async function unfollow(followerId: string) {
    const { error } = await createClient()
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', userId)

    if (error) {
      toast.error('フォローを解除できませんでした')
      return
    }
    setIsFollowing(false)
    toast.success('フォローを解除しました')
  }

  async function follow(followerId: string) {
    const supabase = createClient()
    const [{ data: profile }, { count }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', followerId).single(),
      supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', followerId),
    ])
    const { maxFollowing } = getProfileLimits(profile)
    if ((count ?? 0) >= maxFollowing) {
      toast.error(`フォロー上限（${maxFollowing}人）に達しています。ウォレットを取得すると上限がなくなります。`)
      return
    }

    const { error } = await supabase.from('follows').insert({ follower_id: followerId, following_id: userId })
    if (error) {
      toast.error('フォローに失敗しました')
      return
    }
    setIsFollowing(true)
    toast.success('フォローしました')
  }

  async function handleClick(e: MouseEvent) {
    // リンクになっているカードの中でも使う
    e.preventDefault()
    e.stopPropagation()

    if (!currentUserId) {
      router.push('/auth/login')
      return
    }
    setLoading(true)
    await (isFollowing ? unfollow(currentUserId) : follow(currentUserId))
    setLoading(false)
  }

  if (currentUserId === userId) return null

  const Icon = loading ? Loader2 : isFollowing ? UserCheck : UserPlus
  return (
    <Button
      variant={isFollowing ? 'outline' : 'default'}
      size="sm"
      onClick={handleClick}
      disabled={loading}
      className="gap-2"
    >
      <Icon className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
      {isFollowing ? 'フォロー中' : 'フォロー'}
    </Button>
  )
}
