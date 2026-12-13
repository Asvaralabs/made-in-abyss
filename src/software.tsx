import { raster } from './raster'
import { useEffect, useRef } from 'react'
import { art, plates, STEP, scale, type View, type Size } from './world'

function ReliefSheet({ i, tilt }: { i: number; tilt: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let live = true
    const img = new Image()
    img.onload = () => {
      if (!live) return
      const ctx = ref.current?.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      const source = ctx.getImageData(0, 0, 1024, 1536),
        buffer = ctx.createImageData(1024, 1536)
      raster(source.data, buffer.data, i, tilt)
      ctx.putImageData(buffer, 0, 0)
    }
    img.src = art(i)
    return () => {
      live = false
    }
  }, [i, tilt])
  return <canvas ref={ref} width={1024} height={1536} style={{ top: i * STEP }} />
}
export function Software({ v, s, tilt }: { v: View; s: Size; tilt: number }) {
  const k = scale(s, v.z)
  return (
    <div
      className="world"
      style={{
        transform:
          'translate(' + (s.w / 2 - v.x * k) + 'px,' + (s.h / 2 - v.y * k) + 'px) scale(' + k + ')',
      }}
    >
      {plates.map((name, i) => (
        <ReliefSheet key={name} i={i} tilt={tilt} />
      ))}
    </div>
  )
}
