import { Still } from './Still'
import { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react'
import Dive from './dive/Dive'
import { districts, level, photo } from './dive/path'
import { createRoot } from 'react-dom/client'
import {
  Search,
  X,
  Bookmark,
  BookMarked,
  CircleHelp,
  ExternalLink,
  Link2,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Shield,
  MapPinned,
  Compass,
  NotebookPen,
  Mountain,
  Eye,
  ArrowUpFromLine,
} from 'lucide-react'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/alegreya/latin-500.css'
import '@fontsource/alegreya/latin-700.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import { AtlasMap, Portrait, icons } from './Map'
import { useBook } from './book'
import {
  entries,
  layers,
  limit,
  scale,
  zoomAt,
  band,
  colors,
  kinds,
  format,
  range,
  acts,
  normalized,
  route,
  find,
  wiki,
  episode,
  type View,
  type Entry,
} from './world'
import './style.css'

type Panel = 'index' | 'book' | 'help' | 'spoilers' | 'detail' | 'layer' | 'search'
const compact = () => matchMedia('(max-width: 800px)').matches
const start = { x: 512, y: 0, z: 1 }
const all = [0, 1, 2, 3, 4, 5]
function App() {
  const { book, setBook, error, ready } = useBook()
  const motion = useRef(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [flight, setFlight] = useState<{ id: number } | null>({ id: 0 })
  const [locationId, locate] = useState(0)
  function enter(id: number) {
    locate(id)
    setFlight({ id })
  }
  function locateEntry(e: Entry) {
    if (e.id === 'brujula') return 2
    const i = e.layer
    const detail = districts[i].slice(3).indexOf(e.id)
    return i * 3 + Math.max(0, detail)
  }

  const [panel, setPanel] = useState<Panel>('index'),
    [sidebar, setSidebar] = useState(!compact()),
    [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<Entry>(),
    [index, setIndex] = useState(0),
    [filter, setFilter] = useState(all),
    [step, setStep] = useState(-1)
  const [msg, setMsg] = useState(''),
    [s, setSize] = useState({ w: innerWidth, h: innerHeight }),
    [view, setView] = useState(start)
  const frame = useRef(0),
    current = useRef(view),
    map = useRef<HTMLElement>(null),
    box = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    timer = useRef(0)
  const prev = useRef<Panel>('index')
  const notice = (message: string) => {
    clearTimeout(timer.current)
    setMsg(message)
    timer.current = window.setTimeout(() => setMsg(''), 3400)
  }
  const v = limit(view, s)
  current.current = v
  const items = entries.filter((e) => e.spoiler <= book.story)
  const visible = items.filter((e) => filter.includes(e.kind))
  const active = flight ? level(locationId) : v.y <= s.h / (2 * scale(s, v.z)) + 0.05 ? 0 : band(v.y)
  const saved = items.filter((e) => book.saved.includes(e.id) || book.notes[e.id])
  const move = useCallback(
    (target: View, animate = false) => {
      cancelAnimationFrame(frame.current)
      const end = limit(target, s),
        a = current.current
      if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return setView(end)
      const start = performance.now(),
        ms = Math.min(900, 310 + Math.abs(a.y - end.y) * 0.14)
      function tick(now: number) {
        const p = Math.min(1, (now - start) / ms),
          t = p * p * (3 - 2 * p)
        setView({ x: a.x + (end.x - a.x) * t, y: a.y + (end.y - a.y) * t, z: a.z + (end.z - a.z) * t })
        if (p < 1) frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [s],
  )
  useLayoutEffect(() => {
    const el = map.current!
    function update() {
      setSize({ w: Math.max(el.clientWidth, 1), h: Math.max(el.clientHeight, 1) })
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    update()
    return () => observer.disconnect()
  }, [])
  function show(p: Panel) {
    if (p !== 'detail') {
      setChosen(undefined)
      if (chosen) history.replaceState(null, '', location.pathname + location.search)
    }
    setPanel(p)
    setSidebar(true)
  }
  function reset() {
    hash.current = ''
    setQuery('')
    setChosen(undefined)
    setStep(-1)
    setPanel('index')
    setSidebar(!compact())
    history.replaceState(null, '', location.pathname + location.search)
  }
  function jump(i: number) {
    reset()
    if (flight) {
      enter(3 * i)
      return
    }
    move({ x: 512, y: i ? layers[i].center : 0, z: 1 }, true)
  }
  function layer(i: number) {
    setIndex(i)
    setChosen(undefined)
    setStep(-1)
    show('layer')
  }
  function open(e: Entry, n = -1) {
    if (e.spoiler > book.story) {
      notice('Esta ficha contiene spoilers. Cambia el alcance de lectura para abrirla.')
      show('spoilers')
      return
    }
    if (panel !== 'detail') prev.current = panel
    setChosen(e)
    show('detail')
    setStep(n)
    if (!filter.includes(e.kind)) setFilter([...filter, e.kind])
    setBook((b) => (b.seen.includes(e.id) ? b : { ...b, seen: [...b.seen, e.id] }))
    if (flight && recordMatch(e) === false) enter(locateEntry(e))
    const z = compact() ? 1.85 : 1.5
    move({ x: e.x, y: e.y + (compact() ? (s.h * 0.22) / scale(s, z) : 0), z }, true)
    history.replaceState(null, '', '#' + e.id)
  }
  function recordMatch(e: Entry) {
    return districts[level(locationId)][3 + (locationId % 3)] === e.id
  }
  function switchMap() {
    const i = level(locationId)
    setFlight(null)
    move({ x: 512, y: i ? layers[i].center : 0, z: 1 })
  }
  function back() {
    if (panel === 'detail' && step === -1 && prev.current !== 'index') {
      show(prev.current)
      setChosen(undefined)
      history.replaceState(null, '', location.pathname + location.search)
    } else reset()
  }
  const hash = useRef(location.hash.slice(1))
  useEffect(() => {
    if (!ready) return
    const e = find(hash.current)
    if (!e) return
    if (book.story >= e.spoiler) {
      hash.current = ''
      open(e)
    } else if (panel === 'index') {
      show('spoilers')
      notice('El enlace requiere ampliar el nivel de spoilers.')
    }
  }, [book.story, ready])
  useEffect(() => {
    if (box.current) box.current.scrollTop = 0
  }, [panel, chosen, index])
  useEffect(() => {
    if (panel === 'search') input.current?.focus()
  }, [panel, sidebar])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') {
        if (sidebar && panel !== 'index') back()
        else if (compact()) setSidebar(false)
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName))
        return
      const k = scale(s, v.z)
      if (e.key === '/') {
        e.preventDefault()
        show('search')
      } else if (/^[0-7]$/.test(e.key)) jump(+e.key)
      else if (e.key === 'Home') jump(0)
      else if (flight) return
      else if (e.key === '+' || e.key === '=')
        v.z >= 1.5 ? enter(active * 3) : move(zoomAt(v, s, v.z * 1.5), true)
      else if (e.key === '-') move(zoomAt(v, s, v.z / 1.5), true)
      else if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown'].includes(e.key)
      ) {
        e.preventDefault()
        const dy =
          e.key === 'PageDown'
            ? s.h * 0.76
            : e.key === 'PageUp'
              ? -s.h * 0.76
              : e.key === 'ArrowUp'
                ? -86
                : e.key === 'ArrowDown'
                  ? 86
                  : 0
        move({
          ...v,
          y: v.y + dy / k,
          x: v.x + (e.key === 'ArrowLeft' ? -86 : e.key === 'ArrowRight' ? 86 : 0) / k,
        })
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const search = normalized(query.trim())
  const match = (x: string) => normalized(x).includes(search)
  const results = visible
    .filter((e) => match([e.name, e.wiki.replaceAll('_', ' '), kinds[e.kind], e.note, e.body].join(' ')))
    .sort((a, b) => Number(match(b.name)) - Number(match(a.name)))
  const l = layers[index]
  const list = (a: Entry[]) =>
    a.map((e) => {
      const Icon = icons[e.kind]
      return (
        <button key={e.id} className="entry" onClick={() => open(e)}>
          <span className="thumb" style={{ color: colors[e.kind] }}>
            {e.portrait !== null ? <Portrait n={e.portrait} /> : <Icon />}
          </span>
          <span>
            {e.name}
            <small>
              {e.layer ? 'Capa ' + layers[e.layer].roman : 'Orth'} · {kinds[e.kind]}
            </small>
          </span>
          {book.saved.includes(e.id) ? (
            <Bookmark size={16} fill="currentColor" />
          ) : book.seen.includes(e.id) ? (
            <Check size={15} />
          ) : null}
        </button>
      )
    })
  function references(slug: string, i: number) {
    return (
      <details>
        <summary>Fuentes y referencias</summary>
        <p>Los enlaces externos pueden revelar la trama.</p>
        <a target="_blank" rel="noreferrer" href={wiki(slug)}>
          Made in Abyss Wiki <ExternalLink size={14} />
        </a>
        <a target="_blank" rel="noreferrer" href={'https://miabyss.com/' + episode(i) + '.html'}>
          Serie y manga · Sitio oficial <ExternalLink size={14} />
        </a>
      </details>
    )
  }
  function journey(n: number) {
    const path = route.map((id) => find(id)!).filter((e) => items.includes(e))
    if (n >= path.length || n < 0) {
      reset()
      notice('Recorrido terminado')
      return
    }
    open(path[n], n)
  }
  function detail(e: Entry) {
    const marked = book.saved.includes(e.id)
    const similar = items
      .filter((o) => o !== e && o.layer === e.layer)
      .sort((a, b) => Math.abs(a.y - e.y) - Math.abs(b.y - e.y))
    return (
      <>
        {step >= 0 && (
          <div className="between steps">
            <button disabled={!step} aria-label="Paso anterior" onClick={() => journey(step - 1)}>
              <ChevronLeft />
            </button>
            <strong>
              Recorrido · {step + 1} / {route.length}
            </strong>
            <button onClick={() => journey(step + 1)} aria-label="Paso siguiente">
              {step === route.length - 1 ? 'Fin' : <ChevronRight />}
            </button>
          </div>
        )}
        <Still key={e.id} id={e.id} name={e.name}>
          {e.portrait !== null ? (
            <Portrait n={e.portrait} />
          ) : (
            <span
              className="scene"
              style={{
                backgroundImage: 'url(' + photo(locateEntry(e)) + ')',
                backgroundPosition: 'center',
                backgroundSize: 'cover',
              }}
            />
          )}
        </Still>
        <div className="between">
          <small>
            {kinds[e.kind]} · {e.layer ? 'Capa ' + layers[e.layer].roman : 'Superficie'}
          </small>
          <div className="tools">
            <button
              title="Copiar enlace"
              aria-label="Copiar enlace"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href)
                  notice('Enlace copiado')
                } catch {
                  notice('El enlace está en la barra de direcciones')
                }
              }}
            >
              <Link2 />
            </button>
            <button
              title="Guardar ficha"
              aria-label="Guardar ficha"
              aria-pressed={marked}
              onClick={() =>
                setBook((b) => ({
                  ...b,
                  saved: marked ? b.saved.filter((i) => i !== e.id) : [...b.saved, e.id],
                }))
              }
            >
              <Bookmark fill={marked ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        <h2>{e.name}</h2>
        <button className="location" onClick={() => layer(e.layer)}>
          <MapPinned size={17} />
          {layers[e.layer].name} · {e.depth !== null ? format(e.depth) : range(e.layer)}
        </button>
        <button
          className="enterScene"
          onClick={() => {
            reset()
            enter(locateEntry(e))
          }}
        >
          <Compass size={17} />
          Explorar en 2.5D
        </button>
        <p>{e.body}</p>
        <p>{e.note}</p>
        <label className="notes">
          <NotebookPen size={16} />
          Mi nota
          <textarea
            aria-label="Mi nota"
            placeholder="Escribe una observación…"
            value={book.notes[e.id] ?? ''}
            maxLength={5000}
            onChange={(a) => {
              const t = a.target.value
              setBook((b) => ({ ...b, notes: { ...b.notes, [e.id]: t } }))
            }}
          />
        </label>
        {references(e.wiki, e.layer)}
        <h3>En los alrededores</h3>
        {list(similar.slice(0, 3))}
      </>
    )
  }
  return (
    <div
      className={
        'app ' + (sidebar ? 'opened ' : '') + (panel === 'detail' || panel === 'layer' ? 'sheet' : '')
      }
    >
      {sidebar && (
        <aside className="paper">
          {panel === 'index' || panel === 'search' ? (
            <>
              <div className="brand">
                <button onClick={() => jump(0)}>
                  <img width="48" src="./compass.svg" alt="" />
                  <span>
                    Made in Abyss<small>Atlas del Abismo</small>
                  </span>
                </button>
                <button className="mobile" title="Cerrar índice" onClick={reset}>
                  <X />
                </button>
              </div>
              <div className="search">
                <Search size={19} />
                <input
                  ref={input}
                  value={query}
                  placeholder="Buscar en el atlas…"
                  aria-label="Buscar en el atlas"
                  onFocus={() => setPanel('search')}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && results.length) open(results[0])
                  }}
                />
                {panel === 'search' ? (
                  <button
                    onClick={() => {
                      setQuery('')
                      setPanel('index')
                    }}
                    aria-label="Cerrar búsqueda"
                  >
                    <X size={18} />
                  </button>
                ) : (
                  <kbd>/</kbd>
                )}
              </div>
            </>
          ) : (
            <div className="bar">
              <button onClick={back}>
                <ChevronLeft size={20} />
                {panel === 'detail' && prev.current !== 'index' && step === -1 ? 'Volver' : 'Atlas'}
              </button>
              <button onClick={reset} title="Cerrar" aria-label="Cerrar">
                <X size={20} />
              </button>
            </div>
          )}
          <div className={'scroll ' + panel} ref={box}>
            {panel === 'index' && (
              <>
                <h3>Capas del Abismo</h3>
                <nav>
                  {layers.map((a, i) => (
                    <div key={a.name} className={'band ' + (i === active ? 'active' : '')}>
                      <button
                        className="go"
                        onClick={() => jump(i)}
                        aria-current={i === active ? 'location' : undefined}
                      >
                        <span className="mini">
                          <span
                            className="scene"
                            style={{
                              backgroundImage: 'url(' + photo(i * 3) + ')',
                              backgroundPosition: 'center',
                              backgroundSize: 'cover',
                            }}
                          />
                          <b>{i ? a.roman : <Mountain size={13} />}</b>
                        </span>
                        <span>
                          {a.name}
                          <small>{range(i)}</small>
                        </span>
                      </button>
                      <button
                        className="info"
                        title={'Acerca de ' + a.name}
                        aria-label={'Acerca de ' + a.name}
                        onClick={() => layer(i)}
                      >
                        <Info size={16} />
                      </button>
                    </div>
                  ))}
                </nav>
              </>
            )}
            {panel === 'search' && (
              <>
                {layers.map((a, i) =>
                  search && match(a.name + ' ' + a.jp) ? (
                    <button key={i} className="entry" onClick={() => jump(i)}>
                      <Mountain />
                      {a.name}
                    </button>
                  ) : null,
                )}
                <h3>{results.length} fichas</h3>
                {list(results)}
                {!results.length && (
                  <p>
                    Sin coincidencias. Prueba otro nombre o revisa los filtros y el nivel de spoilers.
                  </p>
                )}
                {filter.length !== 6 && (
                  <button className="link" onClick={() => setFilter(all)}>
                    Quitar filtros
                  </button>
                )}
              </>
            )}
            {panel === 'layer' && (
              <>
                <div className="hero">
                  <span
                    className="scene"
                    style={{
                      backgroundImage: 'url(' + photo(index * 3) + ')',
                      backgroundPosition: 'center',
                      backgroundSize: 'cover',
                    }}
                  />
                </div>
                <small>
                  {index ? 'Capa ' + l.roman : 'Superficie'} · {l.jp}
                </small>
                <h2>{l.name}</h2>
                <button className="location" onClick={() => jump(index)}>
                  <MapPinned size={18} />
                  {range(index)} · Ir al mapa
                </button>
                <p>{l.description}</p>
                <div className="curse">
                  <strong>
                    <ArrowUpFromLine size={16} /> {index ? 'Maldición al ascender' : 'Punto de partida'}
                  </strong>
                  {l.curse}
                </div>
                {references(l.wiki, index)}
                <h3>Fichas de la zona</h3>
                {list(items.filter((e) => e.layer === index))}
              </>
            )}
            {panel === 'detail' && chosen && detail(chosen)}
            {panel === 'book' && (
              <>
                <small>Diario de expedición</small>
                <h2>Mi cuaderno</h2>
                <p>
                  {items.filter((o) => book.seen.includes(o.id)).length} de {items.length} fichas leídas
                  en este nivel de spoilers.
                </p>
                <progress
                  max={items.length}
                  value={items.filter((o) => book.seen.includes(o.id)).length}
                />
                <h3>Guardadas y anotadas</h3>
                {list(saved)}
                {!saved.length && (
                  <p>
                    Usa el marcador de una ficha o escribe una nota para encontrarla aquí. Se guardan en
                    este navegador.
                  </p>
                )}
                {!!saved.length && (
                  <button
                    className="link"
                    onClick={() => {
                      const data = saved
                        .map(
                          (e) =>
                            '## ' + e.name + '\n\n' + (book.notes[e.id] || '') + '\n\n' + wiki(e.wiki),
                        )
                        .join('\n\n')
                      const a = document.createElement('a')
                      a.href = URL.createObjectURL(
                        new Blob(['# Cuaderno del Abismo\n\n' + data], { type: 'text/markdown' }),
                      )
                      a.download = 'Cuaderno-del-Abismo.md'
                      a.click()
                      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
                    }}
                  >
                    Descargar cuaderno (.md)
                  </button>
                )}
                <h3>Por descubrir</h3>
                {list(items.filter((o) => !book.seen.includes(o.id)).slice(0, 5))}
              </>
            )}
            {panel === 'spoilers' && (
              <>
                <small>Guía de lectura</small>
                <h2>Control de spoilers</h2>
                <p>
                  Elige hasta dónde has llegado. Siempre verás el paisaje, los nombres de las capas, los
                  personajes principales y los efectos de la maldición.
                </p>
                {acts.map((a, i) => (
                  <button
                    className="storyOption"
                    key={i}
                    onClick={() => {
                      setChosen(undefined)
                      setBook((b) => ({ ...b, story: i }))
                      setStep(-1)
                      setPanel('index')
                      if (!hash.current)
                        history.replaceState(null, '', location.pathname + location.search)
                    }}
                  >
                    <span>
                      {a}
                      <small>{entries.filter((e) => e.spoiler <= i).length} fichas visibles</small>
                    </span>
                    {i === book.story && <Check />}
                  </button>
                ))}
                <p>
                  Las notas de fichas ocultas se conservan. Los enlaces de referencia externos pueden
                  revelar detalles posteriores.
                </p>
              </>
            )}
            {panel === 'help' && (
              <>
                <small>Manual de campo</small>
                <h2>Explorar el atlas</h2>
                <p>
                  En 2.5D apunta al centro para descender o a un signo + para entrar en un lugar. Gira la
                  rueda hacia arriba, abre dos dedos o toca el destino. Invierte el gesto para regresar
                  por tus pasos. Puedes arrastrar la vista, girar los objetos de cerca o pausar el
                  movimiento.
                </p>
                <p>
                  En 2D la rueda recorre el corte. Al ampliar con doble clic, pellizco o Ctrl + rueda, la
                  cámara entra en la zona. El botón de capas abre el corte completo. Las fichas, los
                  filtros y el recorrido siguen en el atlas 2D.{' '}
                </p>
                <button
                  className="location"
                  onClick={() => {
                    setFlight(null)
                    journey(0)
                  }}
                >
                  <Compass size={18} />
                  Iniciar recorrido de 13 paradas
                </button>
                <h3>Teclado</h3>
                <p>
                  0–7 selecciona una capa. En 2.5D, ↓ desciende y ↑ regresa. Las flechas laterales mueven
                  la vista. Usa + y − para el zoom, / para buscar y Esc para volver.
                </p>
                <h3>Cómo leer el mapa</h3>
                <p>
                  Al inicio, el indicador marca Orth. Al descender, aproxima la profundidad al centro de
                  la pantalla. La escala vertical varía por capa para dar espacio a los detalles. Las
                  cotas individuales se leen en cada ficha.
                </p>
                <p>
                  La ruta punteada, las posiciones horizontales, los modelos, las ilustraciones y las
                  muestras de especies son interpretaciones artísticas. El trazo se detiene antes de la
                  región menos documentada.
                </p>
                <h3>Créditos</h3>
                <p>
                  Atlas independiente de fans basado en Made in Abyss, obra de Akihito Tsukushi. Sin
                  afiliación oficial. Ilustraciones generadas para este atlas con IA. Las fichas
                  sintetizan referencias de la serie y de la comunidad. En las fichas con «Ver fotograma
                  del anime», la imagen se consulta en miabyss.com y requiere conexión.
                </p>
                {references('The_Abyss', 0)}
              </>
            )}
          </div>
          {error && <p className="warning">El navegador no permitió guardar los cambios.</p>}
          <footer>
            <button onClick={() => show('book')} aria-label="Cuaderno">
              <BookMarked />
              Cuaderno
            </button>
            <button onClick={() => show('spoilers')} aria-label="Control de spoilers">
              {book.story ? <Eye /> : <Shield />}Spoilers
            </button>
            <button onClick={() => show('help')} aria-label="Ayuda">
              <CircleHelp />
              Ayuda
            </button>
          </footer>
        </aside>
      )}
      <main ref={map}>
        {flight ? (
          <Dive
            motion={motion}
            start={flight}
            change={locate}
            toggle={() => setSidebar((a) => !a)}
            side={sidebar}
            map={switchMap}
            visit={jump}
            open={(id) => {
              const e = find(id)
              if (e) open(e)
            }}
          />
        ) : (
          <AtlasMap
            immerse={enter}
            v={v}
            s={s}
            move={move}
            items={items}
            selected={chosen}
            open={open}
            toggle={() => setSidebar((a) => !a)}
            sidebar={sidebar}
            visit={jump}
            active={filter}
            setActive={setFilter}
            story={book.story}
            guide={() => journey(0)}
            showLayer={layer}
            spoilers={() => show('spoilers')}
            notice={notice}
          />
        )}
      </main>
      {!!msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => console.warn('Sin caché local'))
