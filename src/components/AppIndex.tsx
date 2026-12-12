import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { motion, useSpring } from 'motion/react'
import type { Application } from '../content/applications'
import { appHref, titleCase } from '../content/applications'
import { Link } from '../router'
import { Icon } from './ui'

const EASE = [0.22, 1, 0.36, 1] as const
const FOLLOW = { stiffness: 260, damping: 28, mass: 0.6 }

/**
 * The application index at the top of the Applications page. Each row opens that application's page; hovering a row
 * floats a clip of that cell beside the cursor. The clips sit in one vertical strip that slides to the
 * hovered row, so moving down the list reads as one continuous reel.
 *
 * The preview only exists for a fine pointer that can hover. On touch it's just the list.
 */
export function AppIndex({ apps }: { apps: Application[] }) {
  const [active, setActive] = useState<number | null>(null)
  const [warm, setWarm] = useState(false)
  const shown = useRef(false)
  const videos = useRef<(HTMLVideoElement | null)[]>([])
  const x = useSpring(0, FOLLOW)
  const y = useSpring(0, FOLLOW)

  // play the clip in view, pause the rest
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return
      if (i === active) v.play().catch(() => {})
      else v.pause()
    })
  }, [active])

  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    // the first move after entering snaps into place instead of flying in from the last spot
    if (!shown.current) {
      x.jump(e.clientX)
      y.jump(e.clientY)
      shown.current = true
    } else {
      x.set(e.clientX)
      y.set(e.clientY)
    }
  }

  const leave = () => {
    setActive(null)
    shown.current = false
  }

  return (
    <>
      <nav
        className="app-index"
        aria-label="Applications on this page"
        onPointerEnter={() => setWarm(true)}
        onPointerMove={move}
        onPointerLeave={leave}
      >
        {apps.map((a, i) => (
          <Link
            key={a.slug}
            href={appHref(a.slug)}
            className={`app-index__row${active === i ? ' is-active' : ''}`}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
          >
            <span className="app-index__t">{titleCase(a.t)}</span>
            <span className="mono app-index__spec">{a.spec}</span>
            <Icon.Arrow className="app-index__arrow" width={18} height={18} />
          </Link>
        ))}
      </nav>

      {createPortal(
        <motion.div className="app-preview" style={{ x, y }} aria-hidden="true">
          <motion.div
            className="app-preview__frame"
            initial={false}
            animate={{ scale: active === null ? 0 : 1, opacity: active === null ? 0 : 1 }}
            transition={{ duration: active === null ? 0.3 : 0.45, ease: EASE }}
          >
            <motion.div
              className="app-preview__reel"
              initial={false}
              animate={{ y: `${-100 * (active ?? 0)}%` }}
              transition={{ duration: 0.55, ease: EASE }}
            >
              {apps.map((a, i) => (
                <div className="app-preview__clip" key={a.slug}>
                  <video
                    ref={(el) => {
                      videos.current[i] = el
                    }}
                    src={a.video}
                    muted
                    loop
                    playsInline
                    preload={warm ? 'auto' : 'none'}
                  />
                </div>
              ))}
            </motion.div>
          </motion.div>
        </motion.div>,
        document.body,
      )}
    </>
  )
}
