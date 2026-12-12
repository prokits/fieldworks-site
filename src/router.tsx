/**
 * A tiny History-API router. The site is a handful of static pages, so this is all it needs:
 * `usePath()` for the current pathname, `navigate()` to move, and `<Link>` for in-app anchors.
 *
 * Links like `/#pricing` go to the home page and then scroll to that section. A plain `#pricing` still works
 * as an in-page anchor on whatever page you're on.
 *
 * Hosting: every path has to serve `index.html` (an SPA fallback). Vite's dev and preview servers already do.
 */
import { useEffect, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react'

const EVENT = 'fieldworks:navigate'

function subscribe(cb: () => void) {
  window.addEventListener('popstate', cb)
  window.addEventListener(EVENT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener(EVENT, cb)
  }
}

const getPath = () => normalize(window.location.pathname)

function normalize(p: string) {
  return p.length > 1 ? p.replace(/\/+$/, '') : p
}

export function usePath() {
  return useSyncExternalStore(subscribe, getPath, () => '/')
}

function scrollToHash(hash: string, smooth: boolean) {
  const el = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
  if (el) el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  return !!el
}

export function navigate(to: string) {
  const url = new URL(to, window.location.href)
  const samePage = normalize(url.pathname) === getPath() && url.search === window.location.search
  if (samePage) {
    if (url.hash) {
      history.pushState(null, '', url.pathname + url.search + url.hash)
      scrollToHash(url.hash, true)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    return
  }
  history.pushState(null, '', url.pathname + url.search + url.hash)
  window.dispatchEvent(new Event(EVENT))
}

/**
 * After a route change, land at the top of the new page, or at its `#hash` once the page has rendered.
 * Back/forward keeps the browser's own scroll restoration for pages without a hash.
 */
export function useScrollOnRouteChange(path: string) {
  useEffect(() => {
    const hash = window.location.hash
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }
    // the target can mount a frame or two later (lazy sections, motion wrappers)
    let tries = 0
    let id = 0
    const attempt = () => {
      if (scrollToHash(hash, false) || ++tries > 20) return
      id = window.requestAnimationFrame(attempt)
    }
    attempt()
    return () => window.cancelAnimationFrame(id)
  }, [path])
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }

/** An anchor that routes in-app for internal paths and behaves normally for everything else. */
export function Link({ href, onClick, target, ...rest }: LinkProps) {
  const internal = href.startsWith('/') && !href.startsWith('//')
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || !internal || target === '_blank') return
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(href)
  }
  return <a href={href} target={target} onClick={handle} {...rest} />
}
