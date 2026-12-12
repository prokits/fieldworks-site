import { useState } from 'react'

// From https://www.theroboticscompany.in/clients. Confirm the client list before publication.
const clients = [
  ['pg.png', 'PG Electroplast'],
  ['hikrobot.png', 'Hikrobot'],
  ['ford.png', 'Ford'],
  ['zomato.png', 'Zomato'],
  ['tata.png', 'Tata'],
  ['jj_technoplast.png', 'JJ Technoplast'],
  ['crimson.png', 'Crimson'],
  ['cubamars.png', 'Cubamars'],
  ['KB_components.png', 'KB Components'],
  ['iit-delhi.png', 'IIT Delhi'],
  ['genrobotics.svg', 'Genrobotics'],
  ['iit-bombay.png', 'IIT Bombay'],
  ['iit-madras.png', 'IIT Madras'],
  ['aiims.png', 'AIIMS New Delhi'],
  ['meity.png', 'Ministry of Electronics & Information Technology'],
]

export function Clients() {
  const [paused, setPaused] = useState(false)
  return (
    <section className="clients wrap" aria-labelledby="clients-heading">
      <div className="clients__label">
        <h2 id="clients-heading">Clients We Serve</h2>
        <button
          type="button"
          aria-label={paused ? 'Play Client Logos' : 'Pause Client Logos'}
          onClick={() => setPaused(!paused)}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={paused ? 'M4 2L14 8L4 14Z' : 'M3 2h3v12H3zM10 2h3v12h-3z'} />
          </svg>
        </button>
      </div>
      <div className="clients__window">
        <div className="clients__track" style={{ animationPlayState: paused ? 'paused' : undefined }}>
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy}>
              {clients.map(([file, name]) => (
                <li key={file}>
                  <img src={`/clients/${file}`} alt={copy ? '' : name} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
