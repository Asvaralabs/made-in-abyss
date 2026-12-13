import { useRef, useEffect, useState } from 'react'
import {
  Plus,
  Minus,
  Map as Atlas,
  Box,
  Maximize,
  Minimize,
  Eye,
  EyeOff,
  Menu,
  Pause,
  Play,
  ChevronsDown,
  ChevronLeft,
  Scan,
  Info,
  Layers,
  RotateCcw,
  Move3d,
} from 'lucide-react'
import { createPainter } from './paint'
import { choose, gates, Journey, title, level, details, photo, record } from './path'
import { clamp, layers, range } from '../world'
import { Overview } from '../Overview'
import './dive.css'

type Props = {
  start: { id: number }
  motion: { current: boolean }
  change: (n: number) => void
  toggle: () => void
  map: () => void
  visit: (n: number) => void
  open: (id: string) => void
  side: boolean
}
export default function Dive({ start, change, toggle, map, visit, open, side, motion }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [running, run] = useState(motion.current)
  const [scene, setScene] = useState(start.id)
  const [overview, setOverview] = useState(false),
    [full, setFull] = useState(false)
  const [hide, setHide] = useState(false)
  const [back, setBack] = useState(false)
  const [drag, setDrag] = useState(false)
  const state = useRef({ step: (_id?: number) => {}, back: () => {}, home: () => {} })
  const update = useRef(change)
  update.current = change
  const anchors = useRef(new Map<number, HTMLButtonElement>())
  const entry = useRef(start)
  entry.current = start
  useEffect(() => {
    const el = canvas.current!,
      holder = host.current!
    const painter = createPainter(el)
    el.dataset.engine = painter.hardware ? 'webgl' : 'software'
    let source = entry.current,
      journey = new Journey(source.id)
    let pointerX = 0,
      pointerY = 0,
      panX = 0,
      panY = 0,
      x = 0,
      y = 0,
      turn = 0,
      lift = 0
    let time = 0,
      frame = 0,
      last = 0,
      endGesture = 0,
      pauseUntil = 0,
      pinching = false,
      dirty = true
    let dragging = false,
      moved = false
    const pointers = new Map<number, [number, number]>()
    const resize = () => {
      const area = Math.max(1, el.clientHeight * el.clientWidth)
      const dpr = Math.min(
        devicePixelRatio,
        painter.hardware ? 2 : 1.5,
        Math.sqrt((painter.hardware ? 3000000 : 890000) / area),
      )
      el.width = Math.max(1, Math.round(el.clientWidth * dpr))
      el.height = Math.max(1, Math.round(el.clientHeight * dpr))
      dirty = true
    }
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    const sync = () => {
      setScene(journey.id)
      setBack(journey.index > 0)
      update.current(journey.id)
      holder.dataset.stage = String(journey.id)
    }
    function settle() {
      endGesture = 0
      if (!motion.current) {
        journey.position = journey.target
        sync()
        dirty = true
      }
    }
    function command(next?: number) {
      if (next === -1) journey.reverse()
      else journey.advance(next)
      panX = panY = turn = lift = 0
      dirty = true
      settle()
    }
    state.current = {
      step: command,
      back: () => command(-1),
      home: () => {
        panX = panY = turn = lift = pointerX = pointerY = 0
        dirty = true
      },
    }
    function norm(a: number, b: number) {
      const r = el.getBoundingClientRect()
      return [((a - r.left) / r.width) * 2 - 1, 1 - ((b - r.top) / r.height) * 2]
    }
    function destination(a: number, b: number) {
      const [u, v] = norm(a, b)
      const picked = painter.pick(journey.current, u, v)
      if (picked !== undefined) return picked
      let min = Infinity,
        match: number | undefined
      for (const [id, anchor] of anchors.current) {
        const box = anchor.getBoundingClientRect(),
          dd = Math.hypot(a - box.left - box.width / 2, b - box.top - 15)
        if (dd < min) {
          min = dd
          match = id
        }
      }
      return match ?? choose(journey.current, u, v)?.id
    }
    function scrub(amount: number, a: number, b: number) {
      if (performance.now() < pauseUntil) return
      const before = journey.position
      journey.scrub(amount, Number.isInteger(before) ? destination(a, b) : undefined)
      endGesture = performance.now() + 125
      if (Number.isInteger(journey.position) && before !== journey.position) {
        pauseUntil = performance.now() + 200
        panX = panY = turn = lift = 0
      }
      dirty = true
    }
    function wheel(e: WheelEvent) {
      if ((e.target as HTMLElement).closest('.gate,.diveSurface') === null || Math.abs(e.deltaY) < 0.001)
        return
      e.preventDefault()
      const dy = e.deltaY * (e.deltaMode ? 18 : 1)
      scrub(clamp(-dy * (e.ctrlKey ? 0.007 : 0.0025), -0.36, 0.36), e.clientX, e.clientY)
    }
    function down(e: PointerEvent) {
      const onGate = (e.target as HTMLElement).closest('.gate')
      if (e.button !== 0 || (!onGate && e.target !== el)) return
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      if (!onGate) el.setPointerCapture(e.pointerId)
      else onGate.setPointerCapture(e.pointerId)
      dragging = true
      moved = false
      pinching = pointers.size > 1
    }
    function pan(e: PointerEvent) {
      const [a, b] = norm(e.clientX, e.clientY)
      if (e.pointerType !== 'touch') {
        pointerX = a
        pointerY = b
      }
      const old = pointers.get(e.pointerId)
      if (!dragging || !old) return
      const other = [...pointers.entries()].find(([id]) => id !== e.pointerId)?.[1]
      const dx = e.clientX - old[0],
        dy = e.clientY - old[1]
      if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return
      if (!moved) setDrag(true)
      moved = true
      if (other) {
        const now = Math.hypot(e.clientX - other[0], e.clientY - other[1])
        const then = Math.hypot(old[0] - other[0], old[1] - other[1])
        scrub(
          Math.log(Math.max(1, now) / Math.max(1, then)) * 0.96,
          (other[0] + e.clientX) / 2,
          (other[1] + e.clientY) / 2,
        )
      } else if (!pinching) {
        if (journey.id % 3 === 2) {
          turn += dx * 0.013
          lift = clamp(lift + dy * 0.01, -1.15, 1.15)
        } else {
          panX = clamp(panX - (dx / el.clientWidth) * 3, -1, 1)
          panY = clamp(panY + (dy / el.clientHeight) * 3, -1, 1)
        }
      }
      dirty = true
      pointers.set(e.pointerId, [e.clientX, e.clientY])
    }
    function up(e: PointerEvent) {
      if (
        e.target === el &&
        pointers.has(e.pointerId) &&
        e.type === 'pointerup' &&
        !pinching &&
        !moved &&
        journey.settled
      ) {
        const [u, v] = norm(e.clientX, e.clientY)
        const match = painter.pick(journey.current, u, v)
        if (match !== undefined) command(match)
      }
      pointers.delete(e.pointerId)
      if (!pointers.size) {
        dragging = pinching = false
        setDrag(false)
      }
    }
    function guard(e: MouseEvent) {
      if (moved && e.detail && (e.target as HTMLElement).closest('.gate')) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    holder.addEventListener('click', guard, true)
    function key(e: KeyboardEvent) {
      if (
        document.querySelector('dialog[open]') ||
        e.metaKey ||
        e.ctrlKey ||
        /TEXTAREA|INPUT/.test((e.target as HTMLElement).tagName)
      )
        return
      if (['+', '=', 'ArrowDown', 'PageDown'].includes(e.key)) command()
      else if (['-', 'ArrowUp', 'PageUp'].includes(e.key)) command(-1)
      else if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const d = e.key === 'ArrowLeft' ? -1 : 1
        if (journey.id % 3 === 2) turn += d * 0.4
        else panX = clamp(panX + d * 0.22, -1, 1)
        dirty = true
      } else return
      e.preventDefault()
    }
    const dbl = (e: MouseEvent) => {
      if (!moved && journey.settled) command(destination(e.clientX, e.clientY))
    }
    const fullscreen = () => setFull(!!document.fullscreenElement)
    const resetPointer = () => {
      pointerX = pointerY = 0
    }
    holder.addEventListener('wheel', wheel, { passive: false })
    holder.addEventListener('pointerdown', down)
    holder.addEventListener('pointermove', pan)
    holder.addEventListener('pointerup', up)
    holder.addEventListener('pointercancel', up)
    el.addEventListener('pointerleave', resetPointer)
    el.addEventListener('dblclick', dbl)
    window.addEventListener('keydown', key)
    document.addEventListener('fullscreenchange', fullscreen)
    let lastPaint = 0
    function loop(stamp: number) {
      frame = requestAnimationFrame(loop)
      if (stamp - last < (painter.hardware ? 15 : 31)) return
      const elapsed = Math.max(0, (stamp - last) / 1000),
        dt = Math.min(0.16, elapsed)
      last = stamp
      if (source !== entry.current) {
        source = entry.current
        journey = new Journey(source.id)
        x = y = turn = lift = panX = panY = 0
        endGesture = 0
        dirty = true
        sync()
      }
      const moving = !journey.settled
      if (stamp > endGesture) {
        if (!motion.current) journey.position = journey.target
        else journey.tick(Math.min(0.33, elapsed))
        if (moving && journey.settled) {
          x = y = panX = panY = turn = lift = 0
        }
      }
      if (motion.current) time += dt
      if (!motion.current && !dirty && !moving && stamp - lastPaint < 450) return
      lastPaint = stamp
      const easing = motion.current ? 1 - Math.exp(-dt * 7) : 1
      x += ((motion.current ? pointerX * 0.19 : 0) + panX - x) * easing
      y += ((motion.current ? pointerY * 0.17 : 0) + panY - y) * easing
      const pts = painter.render(journey, time, x, y, turn, lift)
      holder.dataset.moving = String(!journey.settled)
      if (holder.dataset.stage !== String(journey.id)) sync()
      if (journey.settled) {
        for (const pt of pts) {
          const pin = anchors.current.get(pt.gate.id)
          if (pin) {
            const edge = Math.min(0.18, 84 / el.clientWidth)
            pin.style.left = clamp(pt.x, edge, 1 - edge) * 100 + '%'
            pin.style.top = clamp(pt.y, 0.15, el.clientHeight < 620 ? 0.6 : 0.7) * 100 + '%'
          }
        }
      }
      dirty = false
    }
    sync()
    frame = requestAnimationFrame(loop)
    return () => {
      holder.removeEventListener('click', guard, true)
      cancelAnimationFrame(frame)
      observer.disconnect()
      painter.dispose()
      holder.removeEventListener('wheel', wheel)
      holder.removeEventListener('pointerdown', down)
      holder.removeEventListener('pointermove', pan)
      holder.removeEventListener('pointerup', up)
      holder.removeEventListener('pointercancel', up)
      el.removeEventListener('pointerleave', resetPointer)
      el.removeEventListener('dblclick', dbl)
      window.removeEventListener('keydown', key)
      document.removeEventListener('fullscreenchange', fullscreen)
    }
  }, [])
  const zone = level(scene),
    macro = scene % 3 === 2
  const list = gates(scene)
  const home = () => visit(0)
  return (
    <div
      ref={host}
      className={'dive ' + (hide ? 'quiet ' : '') + (macro ? 'macro ' : '') + (drag ? 'grabbing' : '')}
      style={{ backgroundImage: 'url(' + photo(scene) + ')' }}
    >
      <canvas ref={canvas} className="diveSurface" aria-label="Explorar el Abismo en perspectiva" />
      <div className="shade" />
      <div className="headtools">
        <div className="toolbox">
          <button aria-label={side ? 'Ocultar índice' : 'Abrir índice'} onClick={toggle}>
            <Menu />
          </button>
          <i />
          <button aria-pressed={false} onClick={map} title="Mapa ilustrado">
            <Atlas />
            2D
          </button>
          <button aria-pressed={true} onClick={() => state.current.home()} title="Centrar la cámara">
            <Box />
            2.5D
          </button>
        </div>
        <div className="toolbox">
          <button
            aria-label={running ? 'Pausar movimiento' : 'Reanudar movimiento'}
            title={running ? 'Pausar movimiento' : 'Reanudar movimiento'}
            onClick={() => {
              motion.current = !running
              run(!running)
            }}
          >
            {running ? <Pause /> : <Play />}
          </button>
          <button
            title="Anotaciones"
            aria-label={hide ? 'Mostrar anotaciones' : 'Ocultar anotaciones'}
            onClick={() => setHide(!hide)}
          >
            {hide ? <EyeOff /> : <Eye />}
          </button>
          {document.fullscreenEnabled && (
            <button
              aria-label="Pantalla completa"
              onClick={() =>
                full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
              }
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
        </div>
      </div>
      <div className="landings">
        {list.map((g) => (
          <button
            key={g.id}
            ref={(node) => {
              if (node) anchors.current.set(g.id, node)
              else anchors.current.delete(g.id)
            }}
            className={'gate ' + (g.primary ? 'central' : '')}
            style={{ left: (1 + g.x) * 50 + '%', top: macro ? '68%' : (1 - g.y) * 50 + '%' }}
            onClick={() => state.current.step(g.id)}
          >
            <span className="target">{g.primary ? <ChevronsDown /> : <Plus />}</span>
            <span className="gateName">{g.primary && zone < 7 ? 'Descender' : title(g.id)}</span>
          </button>
        ))}
      </div>
      <div className="diveCaption">
        <div className="bandTitle">
          {back && (
            <button onClick={() => state.current.back()}>
              <ChevronLeft size={17} />
              Volver
            </button>
          )}
          <span>{!zone ? 'Superficie' : 'Capa ' + layers[zone].roman + ' · ' + range(zone)}</span>
        </div>
        <button className="fieldtitle" title="Abrir ficha" onClick={() => open(record(scene))}>
          <span>{title(scene)}</span>
          <Info size={18} />
        </button>
        <div className="fieldhelp">
          {macro ? (
            <>
              <Move3d size={16} />
              Arrastra para girar. {details[zone]}
            </>
          ) : (
            <>Apunta y acerca con la rueda o con dos dedos. Arrastra para mirar alrededor.</>
          )}
        </div>
      </div>
      <div className="scale toolbox">
        <button
          aria-label={list.length ? 'Acercar' : 'Volver a Orth'}
          onClick={() => (list.length ? state.current.step() : home())}
        >
          {list.length ? <Plus /> : <RotateCcw />}
        </button>
        <button aria-label="Alejar" disabled={!back} onClick={() => state.current.back()}>
          <Minus />
        </button>
        <i />
        <button aria-label="Centrar cámara" title="Centrar cámara" onClick={() => state.current.home()}>
          <Scan />
        </button>
        <button aria-label="Corte completo" title="Corte completo" onClick={() => setOverview(true)}>
          <Layers />
        </button>
      </div>
      {overview && (
        <Overview
          active={zone}
          close={() => setOverview(false)}
          visit={(i) => {
            setOverview(false)
            visit(i)
          }}
        />
      )}
    </div>
  )
}
