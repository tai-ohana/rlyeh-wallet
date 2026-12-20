'use client'

import { useEffect, useRef } from 'react'

/**
 * 星図の背景。紙（ダークでは深海）の上に、インク一色の星・星座・天球儀の目盛りを薄く刷る。
 * スクロールとマウスで層ごとに違う量だけずれ、奥行きが出る。
 *
 * スキンに付ける背景。標準の画面では使わない（スキン機能ができるまで、どこからも呼ばれない）。
 * 使う側は、いちばん外の要素に `relative isolate bg-background` を付けて、その直下に置く。
 * 色は currentColor なので、明暗の切り替えは CSS 変数だけで済む。
 */

/** 毎回同じ並びになる乱数。サーバーとブラウザで描画がずれないようにする */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function scatter(seed: number, count: number, size: number, minR: number, maxR: number) {
  const random = seeded(seed)
  return Array.from({ length: count }, () => ({
    x: Math.round(10 + random() * (size - 20)),
    y: Math.round(10 + random() * (size - 20)),
    r: Number((minR + random() * (maxR - minR)).toFixed(2)),
    o: Number((0.35 + random() * 0.65).toFixed(2)),
  }))
}

const FAR_TILE = 420
const NEAR_TILE = 760
const CHART_TILE = 1200

const FAR_STARS = scatter(1928, 46, FAR_TILE, 0.5, 1)
const NEAR_STARS = scatter(1890, 16, NEAR_TILE, 1, 1.7)
/** 四方に光の伸びる星 */
const FLARES = [
  { x: 142, y: 208, s: 9 },
  { x: 598, y: 94, s: 6 },
  { x: 452, y: 560, s: 11 },
]

type Point = [number, number]
interface Constellation {
  points: Point[]
  lines: [number, number][]
  /** 真鍮色で刷る、ただ一つの星 */
  brass?: number
}

const CONSTELLATIONS: Constellation[] = [
  // ヒアデス星団とアルデバラン（おうし座）
  {
    points: [[850, 860], [932, 896], [1002, 936], [962, 850], [926, 802], [766, 752], [804, 708]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [4, 6]],
    brass: 0,
  },
  // みなみのうお座とフォーマルハウト
  {
    points: [[50, 320], [116, 280], [194, 288], [258, 332], [200, 372], [120, 366]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]],
  },
  // うみへび座の頭と胴
  {
    points: [[300, 860], [340, 828], [386, 850], [372, 898], [440, 930], [520, 918], [584, 968], [670, 982], [740, 1044]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
  },
]

/** 層ごとの動く量。scroll はスクロール1pxあたり、pointer は端まで動かしたときのpx */
const LAYERS = [
  { tile: FAR_TILE, scroll: 0.04, pointer: 4 },
  { tile: CHART_TILE, scroll: 0.1, pointer: 10 },
  { tile: NEAR_TILE, scroll: 0.2, pointer: 20 },
]
const DIAL_DEG_PER_PX = 0.02

const TICKS = Array.from({ length: 120 }, (_, i) => i)

export function CosmicBackdrop() {
  const layerRefs = useRef<(HTMLDivElement | null)[]>([])
  const dialRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const target = { x: 0, y: 0 }
    const eased = { x: 0, y: 0 }
    let frame = 0

    function draw() {
      frame = 0
      const still = reduced.matches
      const scroll = still ? 0 : window.scrollY

      if (still) {
        target.x = target.y = eased.x = eased.y = 0
      }
      eased.x += (target.x - eased.x) * 0.08
      eased.y += (target.y - eased.y) * 0.08

      LAYERS.forEach(({ tile, scroll: rate, pointer }, i) => {
        // 模様の1枚ぶんで折り返すので、どれだけ長いページでも途切れない
        const wrapped = (((scroll * rate) % tile) + tile) % tile
        const x = -eased.x * pointer
        const y = -wrapped - eased.y * pointer
        const layer = layerRefs.current[i]
        if (layer) layer.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
      })
      if (dialRef.current) {
        dialRef.current.style.transform = `rotate(${(scroll * DIAL_DEG_PER_PX).toFixed(3)}deg)`
      }

      // マウスに追いつくまでだけ続ける。止まっているあいだは何も動かさない
      if (Math.abs(target.x - eased.x) + Math.abs(target.y - eased.y) > 0.002) request()
    }

    function request() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || reduced.matches) return
      target.x = (event.clientX / window.innerWidth) * 2 - 1
      target.y = (event.clientY / window.innerHeight) * 2 - 1
      request()
    }

    request()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    reduced.addEventListener('change', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('pointermove', onPointerMove)
      reduced.removeEventListener('change', request)
    }
  }, [])

  return (
    <div aria-hidden className="cosmic pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ambient print:hidden">
      <div className="cosmic-dial">
        <div ref={dialRef} className="size-full">
          <Dial />
        </div>
      </div>

      <Layer index={0} refs={layerRefs} opacity="var(--cosmic-far)">
        {FAR_STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
        ))}
      </Layer>

      <Layer index={1} refs={layerRefs} opacity="var(--cosmic-chart)">
        {CONSTELLATIONS.map((c, i) => (
          <g key={i}>
            {c.lines.map(([a, b], j) => (
              <line
                key={j}
                x1={c.points[a][0]}
                y1={c.points[a][1]}
                x2={c.points[b][0]}
                y2={c.points[b][1]}
                stroke="currentColor"
                strokeWidth={0.8}
                strokeDasharray="2 4"
                opacity={0.3}
              />
            ))}
            {c.points.map(([x, y], j) =>
              j === c.brass ? (
                <g key={j} style={{ color: 'var(--brass)' }}>
                  <circle cx={x} cy={y} r={3.2} fill="currentColor" />
                  <circle cx={x} cy={y} r={8} fill="none" stroke="currentColor" strokeWidth={0.8} />
                </g>
              ) : (
                <circle key={j} cx={x} cy={y} r={j % 3 === 0 ? 2.4 : 1.7} opacity={0.45} />
              ),
            )}
          </g>
        ))}
      </Layer>

      <Layer index={2} refs={layerRefs} opacity="var(--cosmic-near)">
        {NEAR_STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
        ))}
        {FLARES.map(({ x, y, s }, i) => (
          <path
            key={i}
            d={`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`}
          />
        ))}
      </Layer>
    </div>
  )
}

function Layer({
  index,
  refs,
  opacity,
  children,
}: {
  index: number
  refs: React.RefObject<(HTMLDivElement | null)[]>
  opacity: string
  children: React.ReactNode
}) {
  const { tile, pointer } = LAYERS[index]
  const id = `cosmic-${index}`
  return (
    <div
      ref={(el) => {
        refs.current[index] = el
      }}
      className="absolute will-change-transform"
      // ずらしても端が見えないよう、動く量だけ大きく敷く
      style={{ inset: `${-pointer}px ${-pointer}px ${-(tile + pointer)}px`, opacity }}
    >
      <svg className="size-full" fill="currentColor">
        <defs>
          <pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse">
            {children}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}

/** 天球儀の目盛り盤。スクロールでゆっくり回る */
function Dial() {
  return (
    <svg viewBox="-500 -500 1000 1000" className="size-full" fill="none" stroke="currentColor" strokeWidth={1}>
      <circle r={492} />
      <circle r={452} />
      <circle r={300} strokeDasharray="1 7" strokeLinecap="round" />
      <circle r={168} />
      {TICKS.map((i) => (
        <line key={i} y1={-492} y2={i % 10 === 0 ? -452 : i % 5 === 0 ? -470 : -481} transform={`rotate(${i * 3})`} />
      ))}
      {/* 傾いた軌道と、その上の天体 */}
      <ellipse rx={452} ry={168} transform="rotate(24)" />
      <ellipse rx={452} ry={168} transform="rotate(-52)" strokeDasharray="6 6" />
      <g transform="rotate(24)" fill="currentColor" stroke="none">
        <circle cx={-391.4} cy={84} r={9} />
        <circle cx={226} cy={145.5} r={5} />
      </g>
      {/* 食: 重なる二つの円 */}
      <circle r={46} />
      <path d="M0 -46A46 46 0 1 1 0 46A58 58 0 0 0 0 -46Z" fill="currentColor" stroke="none" />
    </svg>
  )
}
