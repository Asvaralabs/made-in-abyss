import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { art, H, layers, plates, range, STEP } from './world'

type Props = { active: number; close: () => void; visit: (i: number) => void }
export function Overview({ active, close, visit }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [metered, setMetered] = useState(false)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  // Leave Orth and the unknown region outside the six measured intervals.
  const starts = layers.map((l, i) =>
    metered ? (i === 0 ? 0 : 8 + (80 * l.depth) / 15500) : (100 * l.y) / H,
  )
  return (
    <dialog
      className="overview paper"
      aria-label="Corte completo del Abismo"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="overviewBody">
        <div className="between">
          <h2>Corte del Abismo</h2>
          <button aria-label="Cerrar corte" onClick={close}>
            <X />
          </button>
        </div>
        <div className="choice">
          <button aria-pressed={!metered} onClick={() => setMetered(false)}>
            Ilustrado
          </button>
          <button aria-pressed={metered} onClick={() => setMetered(true)}>
            A escala vertical
          </button>
        </div>
        <div className="sections">
          <div className="strip">
            {layers.map((l, i) => {
              const span = (layers[i + 1]?.y ?? H) - l.y
              return (
                <button
                  tabIndex={-1}
                  aria-label={l.name}
                  className="slice"
                  key={l.name}
                  onClick={() => visit(i)}
                  style={{ top: starts[i] + '%', height: (starts[i + 1] ?? 100) - starts[i] + '%' }}
                >
                  {i === 4 ? (
                    <img
                      src="./dive/goblets-wide.webp"
                      alt=""
                      style={{ height: '100%', top: 0, objectFit: 'cover' }}
                    />
                  ) : (
                    plates.map((p, j) =>
                      j * STEP < l.y + span && j * STEP + 1536 > l.y ? (
                        <img
                          key={p}
                          src={art(j)}
                          alt=""
                          style={{
                            height: (100 * 1536) / span + '%',
                            top: (100 * (j * STEP - l.y)) / span + '%',
                          }}
                        />
                      ) : null,
                    )
                  )}
                </button>
              )
            })}
          </div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {layers.map((l, i) => (
              <path
                key={i}
                stroke={i === active ? '#8a3117' : '#976638'}
                strokeWidth={i === active ? 2 : 1}
                vectorEffect="non-scaling-stroke"
                fill="none"
                d={
                  'M0 ' +
                  (starts[i] + (starts[i + 1] ?? 100)) / 2 +
                  ' L24 ' +
                  (starts[i] + (starts[i + 1] ?? 100)) / 2 +
                  ' L78 ' +
                  (i + 0.5) * 12.5 +
                  ' H100'
                }
              />
            ))}
          </svg>
          <div className="overviewLabels">
            {layers.map((l, i) => (
              <button
                key={l.name}
                aria-current={i === active ? 'location' : undefined}
                onClick={() => visit(i)}
              >
                <b>{i ? l.roman : '·'}</b>
                <span>
                  {l.name}
                  <small>{range(i)}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
        <p>
          {metered
            ? 'El grosor de I a VI es proporcional al desnivel. Orth y la séptima capa quedan fuera de escala.'
            : 'Elige una capa para explorarla. El dibujo amplía las zonas más estrechas para mostrar sus detalles.'}
        </p>
      </div>
    </dialog>
  )
}
