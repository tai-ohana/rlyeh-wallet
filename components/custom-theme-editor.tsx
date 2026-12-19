'use client'

import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { RotateCcw } from 'lucide-react'
import { type CustomTheme, contrastRatio, isHexColor } from '@/lib/custom-theme'

const DEFAULT_THEME: CustomTheme = {
  primaryColor: '#6366f1',    // Indigo
  backgroundColor: '#09090b', // Zinc-950
  textColor: '#fafafa',       // Zinc-50
  cardColor: '#18181b',       // Zinc-900
  borderColor: '#27272a',     // Zinc-800
}

const PRESET_THEMES: { name: string; theme: CustomTheme }[] = [
  {
    name: 'ダーク',
    theme: DEFAULT_THEME,
  },
  {
    name: 'コズミックパープル',
    theme: {
      primaryColor: '#a855f7',
      backgroundColor: '#0f0720',
      textColor: '#f0e6ff',
      cardColor: '#1a0d30',
      borderColor: '#2d1a4e',
    },
  },
  {
    name: 'ミスカトニック・ブルー',
    theme: {
      primaryColor: '#3b82f6',
      backgroundColor: '#020617',
      textColor: '#e2e8f0',
      cardColor: '#0f172a',
      borderColor: '#1e293b',
    },
  },
  {
    name: 'クトゥルフ・グリーン',
    theme: {
      primaryColor: '#22c55e',
      backgroundColor: '#022c22',
      textColor: '#dcfce7',
      cardColor: '#052e16',
      borderColor: '#14532d',
    },
  },
  {
    name: 'ニャルラトホテプ',
    theme: {
      primaryColor: '#ef4444',
      backgroundColor: '#1a0000',
      textColor: '#fecaca',
      cardColor: '#2a0000',
      borderColor: '#450a0a',
    },
  },
]

interface CustomThemeEditorProps {
  /** null はテーマなし（サイトの標準の配色） */
  value: CustomTheme | null
  onChange: (theme: CustomTheme | null) => void
  disabled?: boolean
  className?: string
}

export function CustomThemeEditor({
  value,
  onChange,
  disabled = false,
  className,
}: CustomThemeEditorProps) {
  const theme = value ?? DEFAULT_THEME
  const updateColor = (key: keyof CustomTheme, color: string) => onChange({ ...theme, [key]: color })

  const hasInvalidColor = Object.values(theme).some((color) => !isHexColor(color))
  const isHardToRead =
    !hasInvalidColor &&
    Math.min(
      contrastRatio(theme.textColor, theme.cardColor),
      contrastRatio(theme.textColor, theme.backgroundColor),
    ) < 4.5

  const colorFields: { key: keyof CustomTheme; label: string }[] = [
    { key: 'primaryColor', label: 'アクセントカラー' },
    { key: 'backgroundColor', label: '背景色' },
    { key: 'textColor', label: 'テキスト色' },
    { key: 'cardColor', label: 'カード背景色' },
    { key: 'borderColor', label: 'ボーダー色' },
  ]

  return (
    <div className={cn('space-y-4', className)}>
      {/* Presets */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">プリセット</Label>
        <div className="flex flex-wrap gap-2">
          {PRESET_THEMES.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onChange(preset.theme)}
              disabled={disabled}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                'hover:opacity-80 disabled:opacity-50'
              )}
              style={{
                backgroundColor: preset.theme.cardColor,
                color: preset.theme.textColor,
                borderColor: preset.theme.primaryColor,
              }}
            >
              <span
                className="inline-block w-2 h-2 rounded-full mr-1.5"
                style={{ backgroundColor: preset.theme.primaryColor }}
              />
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Color Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {colorFields.map(({ key, label }) => (
          <div key={key} className="space-y-1">
            <Label className="text-xs text-muted-foreground">{label}</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label={label}
                value={isHexColor(theme[key]) ? theme[key] : '#000000'}
                onChange={(e) => updateColor(key, e.target.value)}
                disabled={disabled}
                className="w-8 h-8 rounded border border-border cursor-pointer"
              />
              <Input
                aria-label={`${label}のカラーコード`}
                aria-invalid={!isHexColor(theme[key])}
                value={theme[key]}
                onChange={(e) => updateColor(key, e.target.value)}
                disabled={disabled}
                className="text-sm font-mono"
                placeholder="#000000"
              />
            </div>
          </div>
        ))}
      </div>

      {hasInvalidColor && (
        <p className="text-xs text-destructive">カラーコードは #1a2b3c のように、# と6桁で入力してください。</p>
      )}
      {isHardToRead && (
        <p className="text-xs text-amber-600">文字と背景の色が近く、読みにくい配色です。</p>
      )}

      {/* Preview */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">プレビュー{!value && '（いまはテーマなし。色を選ぶと適用されます）'}</Label>
        <div
          className="rounded-lg p-4 border"
          style={{
            backgroundColor: theme.backgroundColor,
            borderColor: theme.borderColor,
          }}
        >
          <div
            className="rounded-md p-3 border"
            style={{
              backgroundColor: theme.cardColor,
              borderColor: theme.borderColor,
            }}
          >
            <p style={{ color: theme.textColor }} className="text-sm font-medium mb-1">
              サンプルプロフィール
            </p>
            <p style={{ color: theme.textColor }} className="text-xs opacity-70 mb-2">
              TRPGセッション記録 — Call of Cthulhu
            </p>
            <span
              className="text-xs px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: theme.primaryColor + '20',
                color: theme.primaryColor,
              }}
            >
              配信者
            </span>
          </div>
        </div>
      </div>

      {/* Reset Button */}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onChange(null)}
        disabled={disabled || !value}
        className="text-muted-foreground"
      >
        <RotateCcw className="w-3.5 h-3.5 mr-1" />
        テーマを使わない
      </Button>
    </div>
  )
}
