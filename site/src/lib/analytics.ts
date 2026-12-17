import { readConsent } from './consent'

/**
 * The Disha Trails Google Tag Manager container ID (GTM-…), set per build. Without it the site
 * loads no analytics, shows no cookie banner and the privacy page says so.
 */
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? ''

/**
 * Temporary: false loads GTM and sends events by default, until the visitor opts out in the footer's cookie preferences. Set to true to restore the consent
 * gate (banner, "Accept all", cookie withdrawal). See docs/analytics.md.
 */
export const REQUIRE_CONSENT = false

/**
 * True when analytics may run. With consent required, only after "Accept all". Otherwise it is on
 * by default and off once the visitor turns it off in the cookie preferences.
 */
export function analyticsAllowed() {
  const choice = readConsent()?.analytics
  return REQUIRE_CONSENT ? choice === true : choice !== false
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>
  }
}

/** Loads Google Tag Manager once. Call this only after the visitor accepted analytics. */
export function loadGtm() {
  if (!GTM_ID || typeof window === 'undefined' || document.getElementById('gtm-script')) return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.id = 'gtm-script'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.appendChild(script)
}

/**
 * Sends an event to Google Tag Manager, but only if the visitor accepted analytics.
 * Tag Manager decides what to do with it (see docs/analytics.md).
 */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined' || !analyticsAllowed()) return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event, ...params })
}

/** Groups pages for reports: home, trails, trail, map, docs, privacy or other. */
export function pageType(pathname: string) {
  const path = pathname.replace(/\/$/, '') || '/'
  if (path === '/') return 'home'
  if (path === '/trails') return 'trails'
  if (path.startsWith('/trails/')) return 'trail'
  if (path.startsWith('/maps')) return 'map'
  if (path.startsWith('/docs')) return 'docs'
  if (path === '/privacy' || path === '/terms') return 'legal'
  return 'other'
}

/** Seconds of visible time on a page at which `engaged_time` is sent. */
export const ENGAGED_SECONDS = [15, 30, 60, 120, 180]

/** Scroll depths, in percent, at which `scroll_depth` is sent. */
export const SCROLL_DEPTHS = [25, 50, 75, 100]

/** Describes a clicked link or button for `cta_click`, or returns null when it is not worth tracking. */
export function describeClick(target: EventTarget | null): Record<string, unknown> | null {
  const el = (target as Element | null)?.closest?.('a[href], [data-cta]')
  if (!el) return null
  const named = el.getAttribute('data-cta')
  const href = el.getAttribute('href') || ''
  // Skip in-page anchors, mailto and tel links.
  if (!named && (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:'))) {
    return null
  }
  let destination = href
  try {
    const url = new URL(href, window.location.href)
    destination = url.hostname === window.location.hostname ? url.pathname : url.hostname
  } catch {
    // keep the raw href
  }
  const area = el.closest('header')
    ? 'header'
    : el.closest('footer')
      ? 'footer'
      : el.closest('main')
        ? 'main'
        : 'other'
  return {
    cta_name: named || '',
    link_text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60),
    link_destination: destination,
    cta_area: area,
  }
}
