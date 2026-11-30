// ABOUTME: Steps of the guided tour (one per main section of the site) and the "don't show again" memory
// ABOUTME: Owner: Federico, with Gian's OK. Targets are found in the page at run time; missing ones center the card

import type { MobileTab } from '../panels/MobileTabs'

export interface TourStep {
  id: string
  title: string
  body: string
  /** The element to highlight, or null (the card is then centered, e.g. a panel hidden on phones). */
  target: () => Element | null
  /** Phone section that holds the target; App switches to it before the step is shown. */
  tab?: MobileTab
  /** "inside": the card sits in the top-right corner of the target (for a target as large as the globe). */
  placement?: 'beside' | 'inside'
}

/** The `.panel` section whose heading reads `title`. */
function panelTitled(title: string): Element | null {
  const heading = [...document.querySelectorAll('aside .panel h2')].find((h) => h.textContent?.trim() === title)
  return heading?.closest('.panel') ?? null
}

/** A dock pill whose text starts with `label`, or the open box that replaced it. */
function dock(label: string, openSelector: string): Element | null {
  const pill = [...document.querySelectorAll('.dock button')].find((b) => b.textContent?.trim().startsWith(label))
  return pill ?? document.querySelector(openSelector)
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'globe',
    title: 'The Moon in 3D',
    body: 'Lit by the real Sun at the chosen time. Drag to turn it, scroll to zoom, and click any point to analyze it.',
    target: () => document.querySelector('.stage canvas'),
    tab: 'globe',
    placement: 'inside',
  },
  {
    id: 'views',
    title: 'Views',
    body: 'Jump to the near side, the far side or a pole. "Uniform light" removes the shadows to read the terrain.',
    target: () => document.querySelector('.toolbar'),
    tab: 'globe',
  },
  {
    id: 'legend',
    title: 'Legend and data',
    body: 'Show or hide each kind of landing site on the globe. The time of the sunlight shown and the NASA data sources are here too.',
    target: () => document.querySelector('.legend'),
    tab: 'globe',
  },
  {
    id: 'catalog',
    title: 'Landing site catalog',
    body: 'Historic and planned landing sites: Apollo, Luna, Chang\'e, CLPS and the Artemis candidate regions. Pick one to evaluate it.',
    target: () => document.querySelector('aside .sites')?.closest('.panel') ?? null,
    tab: 'sites',
  },
  {
    id: 'custom',
    title: 'Your landing sites',
    body: 'The points you saved yourself. Rename or delete them; with an account you can also propose them for the shared catalog.',
    target: () => panelTitled('Custom landing sites'),
    tab: 'sites',
  },
  {
    id: 'coordinates',
    title: 'Any point, by coordinates',
    body: 'Type a latitude and an east longitude, or click the globe. Then give the point a name and a description and save it.',
    target: () => panelTitled('Coordinates'),
    tab: 'sites',
  },
  {
    id: 'evaluation',
    title: 'Landing site evaluation',
    body: 'For the selected site: Sun and Earth elevation against the real terrain horizon, sunlight and Earth-contact metrics and the landing slope, over the time window you choose. The time wheel moves the globe through time.',
    target: () => document.querySelector('.group-analysis'),
    tab: 'analysis',
  },
  {
    id: 'mission',
    title: 'Mission analysis',
    body: 'Once a site is selected, "Mission analysis" stress-tests the landing: what if the launch slips, or the lander touches down off target?',
    target: () => document.querySelector('.analysis-button') ?? document.querySelector('.group-analysis'),
    tab: 'analysis',
  },
  {
    id: 'ai',
    title: 'AI assistant',
    body: 'Describe a mission in plain words: the AI turns it into requirements and ranks the landing sites, while every number comes from the engine. It needs your own Anthropic API key.',
    target: () => dock('AI assistant', '.ai-box'),
    tab: 'globe',
  },
  {
    id: 'tradeoff',
    title: 'Trade-off',
    body: 'Compare up to 4 sites with AHP weights, a consistency check and a sensitivity analysis, and export everything to Excel.',
    target: () => dock('Trade-off', '.cmp-dialog'),
    tab: 'globe',
  },
  {
    id: 'report',
    title: 'PDF report',
    body: 'Choose the sections and print a report of your analysis, with a live A4 preview.',
    target: () => dock('Report', '.rpt-dialog'),
    tab: 'globe',
  },
  {
    id: 'account',
    title: 'Account (optional)',
    body: 'Log in to keep your landing sites and to propose them for the shared catalog. Everything else works without an account.',
    target: () => document.querySelector('.account-button'),
    tab: 'globe',
  },
  {
    id: 'restart',
    title: 'That\'s the tour',
    body: 'You can start it again at any time from this button.',
    target: () => document.querySelector('.tour-button'),
    tab: 'globe',
  },
]

/** localStorage key set when the visitor asked not to see the welcome banner again (or finished the tour). */
export const TOUR_DISMISSED_KEY = 'lunarnav-tour-dismissed'

/** Whether the welcome banner should open on this visit; storage errors (private mode) count as a first visit. */
export function shouldShowWelcome(storage: Pick<Storage, 'getItem'> | undefined): boolean {
  try {
    return storage?.getItem(TOUR_DISMISSED_KEY) !== '1'
  } catch {
    return true
  }
}

/** Remember that the welcome banner must not open again on this device. */
export function dismissTour(storage: Pick<Storage, 'setItem'> | undefined): void {
  try {
    storage?.setItem(TOUR_DISMISSED_KEY, '1')
  } catch {
    // Storage unavailable: the banner simply comes back on the next visit.
  }
}

/** Distance of an "inside" card from the top of its target: clears the globe's toolbar and account button. */
export const INSIDE_TOP_OFFSET = 64

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

/**
 * Where to put the step card next to the highlighted rectangle: right, left, below or above it,
 * whichever fits first, clamped inside the viewport; centered when there is no target.
 */
export function placeCard(
  target: Rect | null,
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 16,
  margin = 12,
  placement: 'beside' | 'inside' = 'beside',
): { left: number; top: number } {
  const clamp = (value: number, max: number) => Math.max(margin, Math.min(value, max - margin))
  if (!target) {
    return { left: (viewport.width - card.width) / 2, top: (viewport.height - card.height) / 2 }
  }
  if (placement === 'inside') {
    // Top-right corner, below the row of the toolbar and the account button.
    const left = target.left + target.width - card.width - gap
    return { left: clamp(left, viewport.width - card.width), top: clamp(target.top + INSIDE_TOP_OFFSET, viewport.height - card.height) }
  }
  const midY = target.top + target.height / 2 - card.height / 2
  const midX = target.left + target.width / 2 - card.width / 2
  const right = target.left + target.width + gap
  if (right + card.width + margin <= viewport.width) {
    return { left: right, top: clamp(midY, viewport.height - card.height) }
  }
  const left = target.left - gap - card.width
  if (left >= margin) return { left, top: clamp(midY, viewport.height - card.height) }
  const below = target.top + target.height + gap
  if (below + card.height + margin <= viewport.height) {
    return { left: clamp(midX, viewport.width - card.width), top: below }
  }
  const above = target.top - gap - card.height
  if (above >= margin) return { left: clamp(midX, viewport.width - card.width), top: above }
  // Nothing fits beside a very large target (e.g. the globe on a phone): overlap its lower part.
  return { left: clamp(midX, viewport.width - card.width), top: clamp(viewport.height - card.height - margin, viewport.height - card.height) }
}
