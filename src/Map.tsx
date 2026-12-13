import { useEffect, useMemo, useRef, useState, type PointerEvent as PE } from 'react'
import { Overview } from './Overview'
import { Locator, Ruler } from './Locator'
import { districts } from './dive/path'
import {
  Layers,
  Map as MapIcon,
  Box,
  SlidersHorizontal,
  Maximize,
  Minimize,
  Plus,
  Minus,
  Scan,
  Menu,
  Landmark,
  UserRound,
  Leaf,
  Gem,
  ScrollText,
  Orbit,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Check,
  Info,
  BookOpen,
} from 'lucide-react'
import {
  art,
  clamp,
  colors,
  coords,
  depth,
  limit,
  kinds,
  plates,
  scale,
  STEP,
  trail,
  zoomAt,
  band,
  layers,
  type Size,
  type View,
  type Entry,
} from './world'

export const icons = [Landmark, UserRound, Leaf, Gem, ScrollText, Orbit]
export function Portrait({ n }: { n: number }) {
  const i = n % 12
  return (
    <span
      aria-hidden
      className="portrait"
      style={{
        backgroundImage: 'url(./art/' + (n < 12 ? 'portraits' : 'specimens') + '.webp)',
        backgroundPosition: ((i % 4) * 100) / 3 + '% ' + Math.floor(i / 4) * 50 + '%',
      }}
    />
  )
}
type MapProps = {
  immerse: (id: number) => void
  v: View
  s: Size
  move: (v: View, animated?: boolean) => void
  items: Entry[]
  selected?: Entry
  open: (e: Entry) => void
  toggle: () => void
  showLayer: (i: number) => void
  sidebar: boolean
  guide: () => void
  spoilers: () => void
  story: number
  visit: (i: number) => void
  active: number[]
  setActive: (a: number[]) => void
  notice: (s: string) => void
}
function pathData() {
  const pts = trail
  return pts.reduce((path, [x, y], i) => {
    if (i === 0) return 'M' + x + ' ' + y
    const [a, b] = pts[i - 1]
    return (
      path +
      ' C' +
      a +
      ' ' +
      (b + (y - b) * 0.52) +
      ' ' +
      x +
      ' ' +
      (b + (y - b) * 0.48) +
      ' ' +
      x +
      ' ' +
      y
    )
  }, '')
}
export function AtlasMap({
  immerse,
  v,
  s,
  move,
  visit,
  items,
  selected,
  open,
  toggle,
  sidebar,
  guide,
  showLayer,
  spoilers,
  story,
  active,
  setActive,
  notice,
}: MapProps) {
  const [filters, setFilters] = useState(false),
    [route, setRoute] = useState(true),
    [clean, setClean] = useState(false)
  const [overview, setOverview] = useState(false)
  const [full, setFull] = useState(false)
  const [lines, setLines] = useState<boolean>()
  const ruler = lines ?? v.z >= 1.75
  const surface = useRef<HTMLDivElement>(null),
    pointers = useRef(new Map<number, number[]>())
  const last = useRef(v),
    dragged = useRef(false),
    start = useRef([0, 0])
  last.current = v
  const k = scale(s, v.z),
    mobile = s.w < 580
  const layer = v.y <= s.h / (2 * k) + 0.05 ? 0 : band(v.y)
  function enterAt(p: View) {
    const nearest = items
      .filter((e) => e.layer === band(p.y))
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
    const id = band(p.y)
    const zone =
      nearest && Math.hypot(nearest.x - p.x, nearest.y - p.y) < 145
        ? districts[id].slice(3).indexOf(nearest.id)
        : 0
    immerse(zone < 0 && nearest?.id === 'brujula' ? 2 : id * 3 + Math.max(0, zone))
  }
  function zoomTo(p: View, animate = false, x = 0, y = 0) {
    if (p.z >= 1.98) enterAt({ ...p, x: p.x + x / scale(s, p.z), y: p.y + y / scale(s, p.z) })
    else move(p, animate)
  }
  function jump(n: number) {
    if (n >= 1.98) immerse(layer * 3)
    else move(zoomAt(v, s, n), true)
  }
  useEffect(() => {
    const el = surface.current!
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const p = last.current,
        m = scale(s, p.z),
        a = el.getBoundingClientRect(),
        f = e.deltaMode === 1 ? 20 : 1
      last.current =
        e.ctrlKey || e.metaKey
          ? zoomAt(
              p,
              s,
              p.z * Math.exp(-e.deltaY * 0.009 * f),
              e.clientX - a.x - s.w / 2,
              e.clientY - a.y - s.h / 2,
            )
          : limit({ ...p, y: p.y + (e.deltaY * f) / m, x: p.x + (e.deltaX * f) / m }, s)
      zoomTo(last.current, false, e.clientX - a.x - s.w / 2, e.clientY - a.y - s.h / 2)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [move, s])
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement)
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilters(false)
        setClean(false)
      }
    }
    document.addEventListener('fullscreenchange', on)
    window.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('fullscreenchange', on)
      window.removeEventListener('keydown', close)
    }
  }, [])
  function pointerDown(e: PE) {
    if (e.button !== 0) return
    setFilters(false)
    if (!pointers.current.size) {
      dragged.current = false
      start.current = [e.clientX, e.clientY]
    }
    pointers.current.set(e.pointerId, [e.clientX, e.clientY])
    ;(e.target as Element).setPointerCapture(e.pointerId)
  }
  function pan(e: PE) {
    const p = pointers.current,
      old = p.get(e.pointerId)
    if (!old) return
    const a = e.clientX,
      b = e.clientY
    if (!dragged.current && p.size === 1 && Math.hypot(a - start.current[0], b - start.current[1]) < 4)
      return
    dragged.current = true
    const other = Array.from(p.entries()).find(([id]) => id !== e.pointerId)?.[1]
    p.set(e.pointerId, [a, b])
    let view = last.current
    if (other) {
      const [x, y] = other,
        rect = surface.current!.getBoundingClientRect()
      const z = (view.z * Math.hypot(a - x, b - y)) / Math.max(1, Math.hypot(old[0] - x, old[1] - y))
      view = zoomAt(view, s, z, (old[0] + x - s.w) / 2 - rect.x, (old[1] + y - s.h) / 2 - rect.y)
    }
    const factor = scale(s, view.z) * (other ? 2 : 1)
    last.current = limit(
      { ...view, x: view.x - (a - old[0]) / factor, y: view.y - (b - old[1]) / factor },
      s,
    )
    const rect = surface.current!.getBoundingClientRect()
    zoomTo(
      last.current,
      false,
      (a + (other?.[0] ?? a) - s.w) / 2 - rect.x,
      (b + (other?.[1] ?? b) - s.h) / 2 - rect.y,
    )
  }
  const path = useMemo(pathData, [])
  useEffect(() => {
    if (selected) setClean(false)
  }, [selected])
  const solo = active.length < 6
  const eligible = items.filter(
    (e) => active.includes(e.kind) && (1 + (e.zoom - 1) * 0.4 <= v.z + 0.04 || selected === e || solo),
  )
  const pins = eligible
    .filter(
      (e) =>
        !mobile ||
        v.z > 1.25 ||
        solo ||
        e === selected ||
        ![
          'puerto',
          'gondola',
          'molinos',
          'marulk',
          'eterna',
          'meinya',
          'prushka',
          'ruinas',
          'orbe',
          'copas',
          'aves',
        ].includes(e.id),
    )
    .map((e) => {
      const [x, y] = coords(v, s, e.x, e.y)
      return { e, x, y }
    })
    .filter(({ x, y }) => x > -45 && y > -45 && x < s.w + 45 && y < s.h + 60)
    .sort((a, b) => Number(b.e === selected) - Number(a.e === selected) || a.e.zoom - b.e.zoom)
  const boxes: number[][] = []
  const annotated = pins.map(({ e, x, y }) => {
    const w = Math.min(198, Math.max(54, e.name.length * 7.65 + 23)),
      h = mobile ? 39 : 48
    const box = [x - w / 2, y - h, x + w / 2, y + 30]
    const label =
      (e === selected ||
        ((y < s.h - 138 || x > 380) &&
          (x < s.w - 114 || y < s.h - 265) &&
          y > 35 &&
          x > 12 &&
          x < s.w - 12)) &&
      !boxes.some(([l, t, r, b]) => box[0] < r && box[2] > l && box[1] < b && box[3] > t)
    boxes.push(label ? box : [x - 18, y - 21, x + 18, y + 20])
    return { e, x, y, label }
  })
  async function fullscreen() {
    try {
      if (full) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notice('Tu navegador no admite pantalla completa. Puedes ocultar el panel lateral.')
    }
  }
  return (
    <>
      <div
        className="surface"
        ref={surface}
        aria-label="Mapa del Abismo"
        tabIndex={0}
        onPointerDown={pointerDown}
        onPointerMove={pan}
        onLostPointerCapture={(e) => pointers.current.delete(e.pointerId)}
        onPointerUp={(e) => pointers.current.delete(e.pointerId)}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        onClickCapture={(e) => {
          if (e.detail && dragged.current) {
            e.stopPropagation()
            e.preventDefault()
          }
        }}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          const r = surface.current!.getBoundingClientRect()
          enterAt({
            ...v,
            x: v.x + (e.clientX - r.x - s.w / 2) / k,
            y: v.y + (e.clientY - r.y - s.h / 2) / k,
          })
        }}
      >
        <div
          className="world"
          style={{
            transform:
              'translate(' + (s.w / 2 - v.x * k) + 'px,' + (s.h / 2 - v.y * k) + 'px) scale(' + k + ')',
          }}
        >
          {plates.map((p, i) => (
            <img
              draggable={false}
              key={p}
              alt=""
              width="1024"
              height="1536"
              style={{ top: i * STEP }}
              src={art(i)}
            />
          ))}
          <img
            src="./dive/goblets-wide.webp"
            alt=""
            width="1024"
            height="586"
            style={{
              top: 2840,
              objectFit: 'cover',
              maskImage: 'linear-gradient(transparent,#000 115px,#000 84%,transparent)',
            }}
          />
        </div>
        <div className="vignette" />
        {!clean && ruler && <Ruler v={v} s={s} />}
        {!clean && route && (
          <svg className="trail" width={s.w} height={s.h} aria-hidden>
            <g
              transform={
                'translate(' + (s.w / 2 - v.x * k) + ' ' + (s.h / 2 - v.y * k) + ') scale(' + k + ')'
              }
            >
              <path
                d={path}
                stroke="#ffe9aa"
                opacity=".85"
                strokeWidth="4.6"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={path}
                stroke="#853a1c"
                strokeWidth="2.6"
                strokeDasharray="5 7"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </svg>
        )}
        {!clean &&
          annotated.map(({ e, x, y, label }) => {
            const Icon = icons[e.kind]
            const sketch = e.portrait !== null && k > 2.45
            if (e.id === 'orth' && v.z < 1.65 && y > 20)
              return (
                <button
                  key={e.id}
                  onClick={() => open(e)}
                  className="orth"
                  style={{ left: x, top: mobile ? Math.max(78, y) : Math.max(45, y - 12) }}
                >
                  Orth
                </button>
              )
            return (
              <button
                key={e.id}
                className={
                  'marker ' +
                  (sketch ? 'sketch ' : '') +
                  (selected === e ? 'chosen ' : '') +
                  (label ? '' : 'compact ') +
                  (e.kind === 1 && e.portrait !== null ? 'character' : '')
                }
                style={
                  {
                    left: x,
                    top: y,
                    '--ink': colors[e.kind],
                    '--magnify': clamp(k * 24, 74, 226) + 'px',
                  } as React.CSSProperties
                }
                aria-label={e.name}
                title={e.name}
                onClick={() => open(e)}
              >
                <span className="seal">
                  {(e.kind === 1 || sketch) && e.portrait !== null ? (
                    <Portrait n={e.portrait} />
                  ) : (
                    <Icon size={18} />
                  )}
                </span>
                <span
                  className="tag"
                  style={{
                    maxWidth: Math.min(220, s.w - 20),
                    transform:
                      'translateX(' +
                      clamp(
                        0,
                        Math.min(114, e.name.length * 4 + 18) - x,
                        s.w - x - Math.min(114, e.name.length * 4 + 18),
                      ) +
                      'px)',
                  }}
                >
                  {e.name}
                </span>
              </button>
            )
          })}
      </div>
      {!clean && v.z >= 1.48 && <Locator v={v} s={s} move={move} pins={eligible} />}
      <div className="headtools">
        <div className="toolbox">
          <button
            aria-label={sidebar ? 'Ocultar índice' : 'Abrir índice'}
            title="Índice de capas"
            onClick={toggle}
          >
            <Menu />
          </button>
          <i />
          <button aria-pressed={true} onClick={() => jump(1)}>
            <MapIcon />
            2D
          </button>
          <button aria-pressed={false} onClick={() => immerse(layer * 3)}>
            <Box />
            2.5D
          </button>
        </div>
        <div className="toolbox">
          <button onClick={() => setFilters(!filters)} aria-expanded={filters} aria-label="Filtros">
            <SlidersHorizontal />
            <span className="wide">Filtros</span>
            {solo && <b>{active.length}</b>}
          </button>
          <i />
          <button
            onClick={() => setClean(!clean)}
            aria-label={clean ? 'Mostrar anotaciones' : 'Ocultar anotaciones'}
            title="Anotaciones"
          >
            {clean ? <EyeOff /> : <Eye />}
          </button>
          {document.fullscreenEnabled && (
            <>
              <i />
              <button
                className="wide"
                onClick={fullscreen}
                title="Pantalla completa"
                aria-label="Pantalla completa"
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            </>
          )}
        </div>
      </div>
      {filters && (
        <div className="paper filters">
          <div className="between">
            <h2>Filtros</h2>
            <button onClick={() => setActive(solo ? [0, 1, 2, 3, 4, 5] : [])}>
              {solo ? 'Ver todos' : 'Quitar todos'}
            </button>
          </div>
          {kinds.map((name, i) => {
            const Icon = icons[i]
            return (
              <button
                className="filter"
                key={name}
                aria-pressed={active.includes(i)}
                onClick={() => {
                  setClean(false)
                  setActive(active.includes(i) ? active.filter((n) => n !== i) : [...active, i])
                }}
              >
                <Icon color={colors[i]} />
                {name}
                <span>{items.filter((e) => e.kind === i).length}</span>
                <b>{active.includes(i) && <Check size={16} />}</b>
              </button>
            )
          })}
          <button
            className="filter lined"
            aria-pressed={route}
            onClick={() => {
              setClean(false)
              setRoute(!route)
            }}
          >
            <span className="dash" />
            Ruta de descenso
            <span />
            <b>{route && <Check size={16} />}</b>
          </button>
          <button
            className="filter"
            aria-pressed={ruler}
            onClick={() => {
              setClean(false)
              setLines(!ruler)
            }}
          >
            <Scan />
            Cotas de profundidad
            <span />
            <b>{ruler && <Check size={16} />}</b>
          </button>
          <button
            className="filter"
            onClick={() => {
              setFilters(false)
              spoilers()
            }}
          >
            <BookOpen />
            Spoilers<span>{actsLabel(story)}</span>
          </button>
        </div>
      )}
      <div className="instrument">
        <button onClick={() => showLayer(layer)} title="Ficha de la capa" className="reading">
          <img src="./compass.svg" alt="" />
          <span>
            <small>Profundidad</small>
            <strong>{layer ? depth(v.y) : '0 m'}</strong>
          </span>
          <Info size={15} />
        </button>
        <button className="tourStart" onClick={guide} title="Recorrido guiado">
          <BookOpen size={18} />
          Recorrido
        </button>
      </div>
      {overview && (
        <Overview
          active={layer}
          close={() => setOverview(false)}
          visit={(i) => {
            setOverview(false)
            visit(i)
          }}
        />
      )}
      <div className="scale toolbox">
        <button aria-label="Acercar" disabled={v.z >= 1.752} onClick={() => jump(v.z * 1.5)}>
          <Plus />
        </button>
        <button className="ratio" onClick={() => jump(1)} title="Zoom original">
          {+v.z.toFixed(1)}×
        </button>
        <button aria-label="Alejar" disabled={v.z <= 1} onClick={() => jump(v.z / 1.5)}>
          <Minus />
        </button>
        <i />
        <button
          aria-label="Encuadrar capa"
          title="Encuadrar capa"
          onClick={() => move({ x: 512, y: layers[layer].center, z: 1 }, true)}
        >
          <Scan />
        </button>
        <button
          aria-label="Corte completo"
          title="Corte completo"
          onClick={() => {
            setFilters(false)
            setOverview(true)
          }}
        >
          <Layers />
        </button>
      </div>
    </>
  )
}
const actsLabel = (s: number) => ['Sin trama', 'T1', 'Película', 'T2', 'Manga'][s]
