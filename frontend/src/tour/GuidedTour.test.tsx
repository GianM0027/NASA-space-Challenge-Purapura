// ABOUTME: Tests of the guided tour: welcome banner, "don't show again" memory, card placement, step list
// ABOUTME: Owner: Federico, with Gian's OK. Server-side rendering and pure helpers, no DOM needed

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TourButton, TourWelcome } from './GuidedTour'
import { dismissTour, placeCard, shouldShowWelcome, TOUR_DISMISSED_KEY, TOUR_STEPS } from './steps'

const noop = () => undefined

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('TourWelcome', () => {
  it('offers to start, to skip and not to show the banner again', () => {
    const html = renderToStaticMarkup(<TourWelcome onStart={noop} onSkip={noop} />)
    expect(html).toContain('Start the tour')
    expect(html).toContain('Skip')
    expect(html).toContain('Don&#x27;t show this again')
    expect(html).toContain('type="checkbox"')
  })

  it('has a restart button labelled for the toolbar', () => {
    expect(renderToStaticMarkup(<TourButton onClick={noop} />)).toContain('Guided tour')
  })
})

describe('tour memory', () => {
  it('shows the welcome banner until it is dismissed on this device', () => {
    const storage = memoryStorage()
    expect(shouldShowWelcome(storage)).toBe(true)
    dismissTour(storage)
    expect(storage.getItem(TOUR_DISMISSED_KEY)).toBe('1')
    expect(shouldShowWelcome(storage)).toBe(false)
  })

  it('treats unavailable storage as a first visit and never throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(shouldShowWelcome(broken)).toBe(true)
    expect(() => dismissTour(broken)).not.toThrow()
    expect(shouldShowWelcome(undefined)).toBe(true)
  })
})

describe('placeCard', () => {
  const card = { width: 300, height: 200 }
  const viewport = { width: 1000, height: 800 }

  it('centers the card when there is nothing to highlight', () => {
    expect(placeCard(null, card, viewport)).toEqual({ left: 350, top: 300 })
  })

  it('puts the card to the right of a target with room there, vertically centered on it', () => {
    expect(placeCard({ left: 100, top: 300, width: 200, height: 100 }, card, viewport)).toEqual({ left: 316, top: 250 })
  })

  it('falls back to the left, then below, keeping the card inside the screen', () => {
    // Target on the right edge: left of it.
    expect(placeCard({ left: 800, top: 10, width: 190, height: 40 }, card, viewport)).toEqual({ left: 484, top: 12 })
    // Full-width bar at the top: below it, clamped to the margin.
    expect(placeCard({ left: 0, top: 0, width: 1000, height: 60 }, card, viewport)).toEqual({ left: 350, top: 76 })
  })
})

describe('placeCard inside', () => {
  it('puts the card in the top-right corner of a large target, below the toolbar row', () => {
    const globe = { left: 0, top: 0, width: 1200, height: 800 }
    expect(placeCard(globe, { width: 300, height: 200 }, { width: 1500, height: 800 }, 16, 12, 'inside')).toEqual({
      left: 884,
      top: 64,
    })
  })
})

describe('TOUR_STEPS', () => {
  it('covers the main sections of the site once each, ending on the restart button', () => {
    const ids = TOUR_STEPS.map((step) => step.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ['globe', 'catalog', 'custom', 'coordinates', 'evaluation', 'mission', 'ai', 'tradeoff', 'report', 'account']) {
      expect(ids).toContain(id)
    }
    expect(ids[ids.length - 1]).toBe('restart')
  })
})
