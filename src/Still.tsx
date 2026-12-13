import { useState, type ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'

// Episode and still numbers from the official season-one episode galleries.
// Keep these opt-in references separate from both the renderer and the offline cache.
const gallery: Record<string, [number, number]> = {
  riko: [1, 3],
  nat: [4, 4],
  belchero: [1, 4],
  reg: [5, 3],
  lyza: [7, 6],
  hablog: [4, 3],
  aves: [5, 2],
  ozen: [6, 1],
  marulk: [6, 3],
  neritantan: [9, 6],
  madoka: [9, 3],
  orbe: [10, 3],
  nanachi: [12, 5],
  mitty: [12, 1],
  rojo: [1, 6],
}
export function Still({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const [show, toggle] = useState(false)
  const [failed, fail] = useState(false)
  const frame = gallery[id]
  if (!frame) return <div className="hero">{children}</div>
  const [episode, number] = frame
  const ep = String(episode).padStart(2, '0')
  const url = 'https://miabyss.com/images/story/0' + ep + '/p_00' + number + '.jpg'
  return (
    <>
      <div className={show ? 'hero originalStill' : 'hero'}>
        {show && !failed ? (
          <a href={url} rel="noreferrer" target="_blank">
            <img
              src={url}
              referrerPolicy="no-referrer"
              onError={() => fail(true)}
              alt={'Fotograma de referencia de ' + name}
            />
          </a>
        ) : (
          children
        )}
      </div>
      <div className="compare">
        <button aria-pressed={show} onClick={() => toggle(!show)}>
          {show ? 'Ver ilustración' : 'Ver fotograma del anime'}
        </button>
        {show && (
          <a href={'https://miabyss.com/story' + ep + '.html'} target="_blank" rel="noreferrer">
            T1 · Ep. {episode} <ExternalLink size={13} />
          </a>
        )}
      </div>
      {failed && show && (
        <div className="frameNotice">
          No se pudo cargar la imagen. Abre el episodio en el sitio oficial para consultarla.
        </div>
      )}
    </>
  )
}
