import { describe, expect, it } from 'vitest'
import { pageType } from '../src/lib/analytics'

describe('pageType', () => {
  it('groups pages for reports', () => {
    expect(pageType('/')).toBe('home')
    expect(pageType('/trails/')).toBe('trails')
    expect(pageType('/trails/pct/')).toBe('trail')
    expect(pageType('/maps/')).toBe('map')
    expect(pageType('/docs/faq/')).toBe('docs')
    expect(pageType('/privacy/')).toBe('legal')
    expect(pageType('/routes/gr20/')).toBe('other')
  })
})
