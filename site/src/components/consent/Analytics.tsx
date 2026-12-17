'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import {
  ENGAGED_SECONDS,
  SCROLL_DEPTHS,
  analyticsAllowed,
  describeClick,
  loadGtm,
  pageType,
  track,
} from '@/lib/analytics'
import { CONSENT_EVENT, clearAnalyticsCookies } from '@/lib/consent'

/**
 * Runs Google Analytics through Google Tag Manager, only after the visitor accepts, and stops it
 * when they withdraw. Ported from hikaya.io (website-2.0).
 */
export function Analytics() {
  const pathname = usePathname()
  const on = useRef(false)
  const pathRef = useRef(pathname)
  const lastMeta = useRef<string | null>(null)
  pathRef.current = pathname

  // Tells Tag Manager what kind of page this is, once per page and only when allowed.
  function pushMeta() {
    if (!analyticsAllowed() || lastMeta.current === pathRef.current) return
    lastMeta.current = pathRef.current
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event: 'page_meta', page_type: pageType(pathRef.current) })
  }

  useEffect(() => {
    function apply() {
      if (analyticsAllowed()) {
        on.current = true
        loadGtm()
        pushMeta()
      } else if (on.current) {
        // Tag Manager is already in memory, so delete the cookies and reload to stop it.
        clearAnalyticsCookies()
        window.location.reload()
      }
    }
    apply()
    window.addEventListener(CONSENT_EVENT, apply)
    return () => window.removeEventListener(CONSENT_EVENT, apply)
  }, [])

  useEffect(() => {
    pushMeta()
  }, [pathname])

  // One `cta_click` event for any link or tagged button, so Tag Manager needs one trigger.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const details = describeClick(event.target)
      if (details) track('cta_click', details)
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])

  // Scroll depth and time spent reading, restarted on every page.
  useEffect(() => {
    const seen = new Set<number>()
    let seconds = 0
    function onScroll() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const percent = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 100
      for (const depth of SCROLL_DEPTHS) {
        if (percent >= depth - 1 && !seen.has(depth)) {
          seen.add(depth)
          track('scroll_depth', { percent: depth })
        }
      }
    }
    // Counts only while the tab is visible.
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      seconds += 1
      if (ENGAGED_SECONDS.includes(seconds)) track('engaged_time', { seconds })
    }, 1000)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [pathname])

  return null
}
