'use client'

import { forwardRef, useState } from 'react'
import { BookOpen, ChartNoAxesColumn, Check, Dices, Heart, User, Users, type LucideIcon } from 'lucide-react'
import type { Profile, PlayReport, ScenarioPreference } from '@/lib/types'
import { getRolePreferenceLabel, SCENARIO_TENDENCY_TAGS } from '@/lib/trpg-preferences'

interface ProfileCardExportProps {
  profile: Profile
  stats: {
    totalSessions: number
    asKP: number
    asPL: number
    uniqueScenarios: number
    totalHours: number
    survivalRate: number
  }
  favoriteReports: PlayReport[]
  wantToPlayScenarios?: ScenarioPreference[]
}

export const CARD_W = 1080
export const CARD_H = 1440

export const ProfileCardExport = forwardRef<HTMLDivElement, ProfileCardExportProps>(
  function ProfileCardExport({ profile, stats, favoriteReports }, ref) {
    const displayName = profile.display_name || profile.username
    const initial = displayName.charAt(0).toUpperCase()

    // Always render exactly 3 favorite slots (placeholders for empty)
    const favoriteSlots: (PlayReport | null)[] = [
      favoriteReports[0] || null,
      favoriteReports[1] || null,
      favoriteReports[2] || null,
    ]

    return (
      <div
        ref={ref}
        style={{
          width: CARD_W,
          height: CARD_H,
          background: '#f3eee3',
          padding: 40,
          fontFamily:
            '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", system-ui, sans-serif',
          color: '#1a2438',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        {/* ─── Row 1: Avatar+Name | Bio ─── */}
        <div style={{ display: 'flex', gap: 20, height: 290, flexShrink: 0 }}>
          <Section style={{ width: 300, padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Avatar avatarUrl={profile.avatar_url} initial={initial} />
            <div style={{ textAlign: 'center', width: '100%', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {displayName}
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.3, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                @{profile.username}
              </div>
              {profile.tier === 'streamer' && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
                  <TierPill label="配信者" color="#16233a" />
                </div>
              )}
            </div>
          </Section>

          <Section style={{ flex: 1, minWidth: 0, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <SectionTitle icon={User} title="自己紹介" />
            <div
              style={{
                fontSize: 17,
                color: '#4b5563',
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                ...clampLines(7),
              }}
            >
              {profile.bio || '—'}
            </div>
          </Section>
        </div>

        {/* ─── Row 2: Stats | GM/PL ─── */}
        <div style={{ display: 'flex', gap: 20, height: 190, flexShrink: 0 }}>
          <Section style={{ flex: 1, minWidth: 0, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <SectionTitle icon={ChartNoAxesColumn} title="統計" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 10, flex: 1, alignContent: 'center' }}>
              <StatBox label="総セッション" value={stats.totalSessions} suffix="回" />
              <StatBox label="生還率" value={stats.survivalRate} suffix="%" />
              <StatBox label="総プレイ時間" value={Math.round(stats.totalHours)} suffix="h" />
              <StatBox label="KP回数" value={stats.asKP} suffix="回" />
              <StatBox label="PL回数" value={stats.asPL} suffix="回" />
            </div>
          </Section>

          <Section style={{ width: 280, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <SectionTitle icon={Users} title="GM/PL 傾向" />
            <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <RolePreferenceBar value={profile.role_preference} />
            </div>
          </Section>
        </div>

        {/* ─── Row 3: Favorites | Play style ─── */}
        <div style={{ display: 'flex', gap: 20, height: 410, flexShrink: 0 }}>
          <Section style={{ flex: 1, minWidth: 0, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <SectionTitle icon={BookOpen} title="好きなシナリオ" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 14, flex: 1, minHeight: 0 }}>
              {favoriteSlots.map((report, idx) =>
                report ? <ScenarioCard key={report.id} report={report} /> : <ScenarioPlaceholder key={`empty-${idx}`} />
              )}
            </div>
          </Section>

          <Section style={{ width: 280, padding: 28, display: 'flex', flexDirection: 'column' }}>
            <SectionTitle icon={Dices} title="得意な遊び方" />
            {(profile.play_style_tags?.length ?? 0) > 0 || profile.play_style_other ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {profile.play_style_tags?.map((t) => <Tag key={t} label={t} />)}
                </div>
                {profile.play_style_other && (
                  <div style={{ fontSize: 15, color: '#4b5563', lineHeight: 1.6, overflowWrap: 'anywhere', ...clampLines(5) }}>
                    {profile.play_style_other}
                  </div>
                )}
              </div>
            ) : (
              <EmptyHint text="未設定" />
            )}
          </Section>
        </div>

        {/* ─── Row 4: 好きなシナリオ傾向（選択肢は設定画面と同じ） ─── */}
        <Section style={{ flex: 1, minHeight: 0, padding: 28, display: 'flex', flexDirection: 'column' }}>
          <SectionTitle icon={Heart} title="好きなシナリオ傾向" />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              columnGap: 12,
              flex: 1,
              minHeight: 0,
              alignContent: 'space-between',
            }}
          >
            {SCENARIO_TENDENCY_TAGS.map((label) => (
              <Checkbox key={label} label={label} checked={(profile.scenario_tags ?? []).includes(label)} />
            ))}
          </div>
        </Section>

        {/* ─── Footer ─── */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: '#9ca3af',
            fontSize: 13,
            gap: 24,
            flexShrink: 0,
          }}
        >
          <div style={{ fontWeight: 700, color: '#6b7280' }}>R&apos;lyeh Wallet</div>
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>rlyehwallet.com/user/{profile.username}</div>
        </div>
      </div>
    )
  }
)

/** 行数を超えた文字を「…」で切る */
function clampLines(lines: number): React.CSSProperties {
  return { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' }
}

/** 読み込めない画像が1枚でもあると書き出し全体が失敗するため、その画像は使わない */
function useCardImage(src: string | null) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || src === failedSrc) return null
  return {
    src,
    crossOrigin: 'anonymous' as const,
    onError: () => setFailedSrc(src),
    // 画面の準備が終わる前に失敗していた場合は onError が呼ばれない
    ref: (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth === 0) setFailedSrc(src)
    },
  }
}

// ─── Sub components ────────────────────────────────

function Section({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: '#fffdf8',
        borderRadius: 24,
        boxShadow: '0 1px 2px rgba(0,0,0,0.03), 0 4px 12px rgba(0,0,0,0.04)',
        ...style,
      }}
    >
      {children}
    </div>
  )
}

function SectionTitle({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, flexShrink: 0 }}>
      <Icon size={20} color="#8a6d3b" style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 18, fontWeight: 700, color: '#22304a' }}>{title}</span>
    </div>
  )
}

function Avatar({ avatarUrl, initial }: { avatarUrl: string | null; initial: string }) {
  const image = useCardImage(avatarUrl)
  return (
    <div
      style={{
        width: 140,
        height: 140,
        borderRadius: 28,
        overflow: 'hidden',
        flexShrink: 0,
        background: '#e5e7eb',
        position: 'relative',
      }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...image}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 72,
            fontWeight: 700,
            color: '#9ca3af',
            lineHeight: 1,
          }}
        >
          {initial}
        </div>
      )}
    </div>
  )
}

function TierPill({ label, color }: { label: string; color: string }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 700,
        padding: '3px 10px',
        borderRadius: 999,
        background: color,
        color: '#fff',
      }}
    >
      {label}
    </span>
  )
}

function StatBox({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  const text = value.toLocaleString('ja-JP')
  return (
    <div
      style={{
        background: '#f9fafb',
        borderRadius: 12,
        padding: '14px 4px',
        textAlign: 'center',
        border: '1px solid #f3f4f6',
      }}
    >
      <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 6, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: text.length > 5 ? 21 : 26, whiteSpace: 'nowrap', fontWeight: 800, color: '#16233a', lineHeight: '26px' }}>
        {text}
        <span style={{ fontSize: 13, fontWeight: 600, color: '#6b7280', marginLeft: 2 }}>{suffix}</span>
      </div>
    </div>
  )
}

function Tag({ label }: { label: string }) {
  return (
    <div style={{ fontSize: 15, fontWeight: 600, padding: '6px 12px', borderRadius: 8, background: '#f3f4f6', color: '#22304a' }}>
      {label}
    </div>
  )
}

function EmptyHint({ text }: { text: string }) {
  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#fafafa',
        border: '1px dashed #e5e7eb',
        borderRadius: 12,
        color: '#9ca3af',
        fontSize: 13,
        minHeight: 60,
      }}
    >
      {text}
    </div>
  )
}

function ScenarioCard({ report }: { report: PlayReport }) {
  const cover = useCardImage(report.cover_image_url)
  const hasCover = cover !== null
  return (
    <div
      style={{
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #e5e7eb',
        background: '#f3f4f6',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: hasCover ? 'flex-end' : 'center',
        minHeight: 0,
      }}
    >
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          {...cover}
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
      <div
        style={{
          position: 'relative',
          padding: hasCover ? '48px 12px 12px' : 12,
          background: hasCover ? 'linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.65) 55%, rgba(0,0,0,0) 100%)' : undefined,
        }}
      >
        {/* 余白のある要素を行数で切ると次の行がはみ出して見えるため、文字だけを包む */}
        <div
          style={{
            color: hasCover ? '#fffdf8' : '#1a2438',
            textAlign: hasCover ? 'left' : 'center',
            fontSize: 15,
            fontWeight: 700,
            lineHeight: 1.4,
            overflowWrap: 'anywhere',
            ...clampLines(3),
          }}
        >
          {report.scenario_name}
        </div>
      </div>
    </div>
  )
}

function Checkbox({ label, checked }: { label: string; checked: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: 24,
          height: 24,
          borderRadius: 4,
          border: checked ? '2px solid #16233a' : '1.5px solid #d1d5db',
          background: checked ? '#16233a' : '#fffdf8',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fffdf8',
          fontSize: 16,
          fontWeight: 800,
          lineHeight: 1,
        }}
      >
        {checked && <Check size={18} strokeWidth={3.5} />}
      </div>
      <span
        style={{
          fontSize: 18,
          lineHeight: 1.4,
          fontWeight: checked ? 700 : 500,
          color: checked ? '#16233a' : '#9ca3af',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>
    </div>
  )
}

function ScenarioPlaceholder() {
  return (
    <div
      style={{
        borderRadius: 12,
        border: '1px dashed #e5e7eb',
        background: '#fafafa',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#d1d5db',
        fontSize: 11,
      }}
    >
      —
    </div>
  )
}

function RolePreferenceBar({ value }: { value: 'pl_main' | 'gm_main' | 'both' | null }) {
  const position = value === 'gm_main' ? 0 : value === 'both' ? 50 : value === 'pl_main' ? 100 : 50
  const label = value ? getRolePreferenceLabel(value) : '未設定'
  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 12,
          fontWeight: 700,
          marginBottom: 14,
        }}
      >
        <span style={{ color: '#22304a' }}>GM</span>
        <span style={{ color: '#9ca3af', fontWeight: 600 }}>{label}</span>
        <span style={{ color: '#22304a' }}>PL</span>
      </div>
      <div
        style={{
          position: 'relative',
          height: 8,
          background: '#e5e7eb',
          borderRadius: 999,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: -6,
            left: `calc(${position}% - 10px)`,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: '#16233a',
            border: '3px solid #fff',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          }}
        />
      </div>
    </div>
  )
}
