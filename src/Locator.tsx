import {
  art,
  clamp,
  depth,
  entries,
  H,
  layers,
  scale,
  STEP,
  W,
  type Entry,
  type Size,
  type View,
} from './world'
import { useMemo } from 'react'

type Props = { v: View; s: Size; move: (p: View, animate?: boolean) => void; pins: Entry[] }
export function Locator({ v, s, move, pins }: Props) {
  const k = scale(s, v.z),
    h = 1360,
    top = clamp(v.y - h / 2, 0, H - h)
  const rect = {
    left: (100 * (v.x - s.w / (2 * k))) / W + '%',
    top: (100 * (v.y - top - s.h / (2 * k))) / h + '%',
    width: (s.w / k / W) * 100 + '%',
    height: (s.h / k / h) * 100 + '%',
  }
  return (
    <button
      className="locator"
      title="Recentrar en el minimapa"
      aria-label="Recentrar en el minimapa"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        const x = e.detail ? (W * (e.clientX - r.left)) / r.width : 512,
          y = e.detail ? top + (h * (e.clientY - r.top)) / r.height : v.y
        move({ x, y, z: v.z }, true)
      }}
    >
      <span className="miniature">
        {[0, 1, 2, 3].map((i) => (
          <img key={i} alt="" src={art(i)} style={{ top: (100 * (i * STEP - top)) / h + '%' }} />
        ))}
        {pins
          .filter((e) => e.y >= top && e.y < top + h)
          .map((e) => (
            <b key={e.id} style={{ top: (100 * (e.y - top)) / h + '%', left: (100 * e.x) / W + '%' }} />
          ))}
        <i style={rect} />
      </span>
    </button>
  )
}
// Intervals are in drawing coordinates. Each label is interpolated separately.
export function Ruler({ v, s }: Pick<Props, 'v' | 's'>) {
  const k = scale(s, v.z),
    upper = v.y - s.h / (2 * k)
  const step = Math.pow(2, Math.ceil(Math.log2(115 / k)))
  const lines = useMemo(() => {
    const a = []
    for (let y = Math.ceil(upper / step) * step; y < upper + s.h / k; y += step) {
      const p = (y - upper) * k
      if (
        p > 80 &&
        p < s.h - 95 &&
        y > layers[1].y &&
        y < layers[7].y &&
        (y < entries.find((e) => e.id === 'ido')!.y || y > layers[6].y)
      )
        a.push(
          <div key={y} style={{ top: p }}>
            <span>{depth(y)}</span>
          </div>,
        )
    }
    return a
  }, [s.h, k, upper, step])
  return (
    <div className="ruler" aria-hidden>
      {lines}
    </div>
  )
}
