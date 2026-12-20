import type { CSSProperties } from 'react'

export interface CustomTheme {
  primaryColor: string
  backgroundColor: string
  textColor: string
  cardColor: string
  borderColor: string
}

const KEYS = ['primaryColor', 'backgroundColor', 'textColor', 'cardColor', 'borderColor'] as const

export const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

/** 保存されている値を確かめる。1色でも欠けている・形式が違うときは使わない */
export function parseCustomTheme(value: unknown): CustomTheme | null {
  if (!value || typeof value !== 'object') return null
  const theme = value as Record<string, unknown>
  return KEYS.every((key) => isHexColor(theme[key])) ? (value as CustomTheme) : null
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG のコントラスト比（1〜21）。4.5 以上が読みやすさの目安 */
export function contrastRatio(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** テーマの色を、その要素の中だけで使う配色に置き換える */
export function customThemeStyle(theme: CustomTheme): CSSProperties {
  const { primaryColor, backgroundColor, textColor, cardColor, borderColor } = theme
  const subtle = `color-mix(in oklab, ${cardColor} 88%, ${textColor})`
  const onPrimary =
    contrastRatio(primaryColor, '#ffffff') >= contrastRatio(primaryColor, '#000000') ? '#ffffff' : '#000000'

  return {
    '--background': backgroundColor,
    '--foreground': textColor,
    '--card': cardColor,
    '--card-foreground': textColor,
    '--primary': primaryColor,
    '--primary-foreground': onPrimary,
    '--secondary': subtle,
    '--secondary-foreground': textColor,
    '--muted': subtle,
    '--muted-foreground': `color-mix(in oklab, ${textColor} 75%, ${backgroundColor})`,
    '--accent': subtle,
    '--accent-foreground': textColor,
    '--border': borderColor,
    '--input': borderColor,
    '--ring': primaryColor,
    '--glass-bg': cardColor,
    '--glass-bg-strong': cardColor,
    '--glass-border': borderColor,
    '--brass': `color-mix(in oklab, ${primaryColor} 45%, ${textColor})`,
    '--card-edge': `color-mix(in oklab, ${borderColor} 75%, #000000)`,
    backgroundColor,
    color: textColor,
    colorScheme: luminance(backgroundColor) < 0.18 ? 'dark' : 'light',
  } as CSSProperties
}
