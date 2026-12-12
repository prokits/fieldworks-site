import { useState } from 'react'
import { APPLICATIONS, appHref, titleCase } from '../content/applications'
import { Icon } from './ui'

export function AppIndex() {
  const [selected, setSelected] = useState(APPLICATIONS[0])
  return (
    <div className="explorer">
      <div className="drawing explorer__figure" aria-hidden="true">
        {APPLICATIONS.map((app) => (
          <img
            key={app.slug}
            src={`/cells/${app.slug}.webp`}
            alt=""
            loading="lazy"
            className={app === selected ? 'is-current' : ''}
          />
        ))}
        <span className="mono">{selected.spec}</span>
      </div>
      <nav aria-label="Robotic cells" className="explorer__list">
        {APPLICATIONS.map((app) => (
          <a
            key={app.slug}
            className={app === selected ? 'is-current' : ''}
            href={appHref(app.slug)}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setSelected(app)
            }}
            onFocus={() => setSelected(app)}
          >
            <img loading="lazy" src={`/cells/${app.slug}.webp`} alt="" />
            <span>{titleCase(app.t)}</span>
            <Icon.Arrow width={22} height={22} />
          </a>
        ))}
      </nav>
    </div>
  )
}
