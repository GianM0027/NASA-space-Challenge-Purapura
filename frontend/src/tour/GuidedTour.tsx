// ABOUTME: Guided tour of the site: welcome banner on the first visit (start, skip, don't show again),
// ABOUTME: then one highlighted section per step. Owner: Federico, with Gian's OK. Restarted from App's tour button

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { MobileTab } from '../panels/MobileTabs'
import { dismissTour, placeCard, shouldShowWelcome, TOUR_STEPS, type Rect } from './steps'
import './tour.css'

function storage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

/** The welcome banner: what LunarNav is, and the three choices. */
export function TourWelcome(props: { onStart: (forget: boolean) => void; onSkip: (forget: boolean) => void }) {
  const { onStart, onSkip } = props
  const [forget, setForget] = useState(false)
  return (
    <div className="tour-backdrop">
      <section className="tour-welcome" role="dialog" aria-modal="true" aria-labelledby="tour-welcome-title">
        <p className="tour-kicker">Welcome to</p>
        <h2 id="tour-welcome-title">LunarNav</h2>
        <p>
          Find where on the Moon a lander can stay powered and keep talking to Earth: real Sun and Earth positions,
          NASA terrain models, mission analysis, an AI assistant and trade-offs between sites.
        </p>
        <p className="muted">The tour shows the main sections in about a minute.</p>
        <label className="check tour-forget">
          <input type="checkbox" checked={forget} onChange={(event) => setForget(event.target.checked)} />
          Don't show this again
        </label>
        <div className="tour-actions">
          <button onClick={() => onSkip(forget)}>Skip</button>
          <button className="primary" autoFocus onClick={() => onStart(forget)}>
            Start the tour
          </button>
        </div>
      </section>
    </div>
  )
}

function rectOf(element: Element | null): Rect | null {
  if (!element) return null
  const r = element.getBoundingClientRect()
  // Hidden (display: none on this screen size) or off screen: no highlight, centered card.
  if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > window.innerHeight) return null
  const pad = 6
  const left = Math.max(r.left - pad, 2)
  const top = Math.max(r.top - pad, 2)
  return {
    left,
    top,
    width: Math.min(r.right + pad, window.innerWidth - 2) - left,
    height: Math.min(r.bottom + pad, window.innerHeight - 2) - top,
  }
}

/** One step: the spotlight on the target and the card with the text and the navigation. */
function TourStepView(props: { index: number; onIndex: (index: number) => void; onClose: (finished: boolean) => void }) {
  const { index, onIndex, onClose } = props
  const step = TOUR_STEPS[index]
  const last = index === TOUR_STEPS.length - 1
  const card = useRef<HTMLDivElement>(null)
  const [rect, setRect] = useState<Rect | null>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)

  // Bring the target into view once per step (the side column scrolls on its own).
  useEffect(() => {
    step.target()?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [step])

  // Follow the target while it moves (smooth scroll, panels opening, window resize).
  useLayoutEffect(() => {
    let frame = 0
    const update = () => {
      const next = rectOf(step.target())
      setRect((old) =>
        old && next && old.left === next.left && old.top === next.top && old.width === next.width && old.height === next.height
          ? old
          : next,
      )
      const box = card.current
      if (box) {
        const placed = placeCard(
          next,
          { width: box.offsetWidth, height: box.offsetHeight },
          { width: window.innerWidth, height: window.innerHeight },
          16,
          12,
          step.placement,
        )
        setPosition((old) => (old && old.left === placed.left && old.top === placed.top ? old : placed))
      }
      frame = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(frame)
  }, [step])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose(false)
      else if (event.key === 'ArrowRight') {
        if (last) onClose(true)
        else onIndex(index + 1)
      }
      else if (event.key === 'ArrowLeft' && index > 0) onIndex(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, last, onIndex, onClose])

  return (
    <>
      {/* Clicks outside the card are blocked so the tour cannot be lost behind a popup. */}
      <div className={rect ? 'tour-blocker' : 'tour-blocker dim'} />
      {rect && <div className="tour-spotlight" style={rect} />}
      <div
        ref={card}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        style={position ?? { visibility: 'hidden' }}
      >
        <div className="tour-card-head">
          <span className="tour-count">
            {index + 1} / {TOUR_STEPS.length}
          </span>
          <button className="tour-close" aria-label="Close the tour" title="Close the tour" onClick={() => onClose(false)}>
            ×
          </button>
        </div>
        <h3 id="tour-step-title">{step.title}</h3>
        <p>{step.body}</p>
        <div className="tour-progress" aria-hidden="true">
          {TOUR_STEPS.map((s, k) => (
            <i key={s.id} className={k === index ? 'on' : k < index ? 'done' : undefined} />
          ))}
        </div>
        <div className="tour-actions">
          {!last && (
            <button className="link" onClick={() => onClose(false)}>
              Skip tour
            </button>
          )}
          <span className="grow" />
          <button disabled={index === 0} onClick={() => onIndex(index - 1)}>
            Back
          </button>
          <button className="primary" autoFocus onClick={() => (last ? onClose(true) : onIndex(index + 1))}>
            {last ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </>
  )
}

/**
 * The tour. Opens the welcome banner on the first visit (unless dismissed on this device);
 * every change of `restart` (the tour button) starts the steps from the first one.
 */
export function GuidedTour(props: { restart: number; onTab: (tab: MobileTab) => void }) {
  const { restart, onTab } = props
  const [phase, setPhase] = useState<'welcome' | 'steps' | 'closed'>(() =>
    shouldShowWelcome(storage()) ? 'welcome' : 'closed',
  )
  const [index, setIndex] = useState(0)
  // A new value of `restart` (the tour button was clicked) starts the steps from the first one.
  const [handledRestart, setHandledRestart] = useState(restart)
  if (restart !== handledRestart) {
    setHandledRestart(restart)
    setIndex(0)
    setPhase('steps')
  }

  // Phones show one section at a time: open the one that holds the step's target.
  useEffect(() => {
    const tab = TOUR_STEPS[index].tab
    if (phase === 'steps' && tab) onTab(tab)
  }, [phase, index, onTab])

  if (phase === 'welcome') {
    return (
      <TourWelcome
        onStart={(forget) => {
          if (forget) dismissTour(storage())
          setIndex(0)
          setPhase('steps')
        }}
        onSkip={(forget) => {
          if (forget) dismissTour(storage())
          setPhase('closed')
        }}
      />
    )
  }
  if (phase === 'steps') {
    return (
      <TourStepView
        index={index}
        onIndex={setIndex}
        onClose={(finished) => {
          // Finishing the tour also counts as "seen": no banner on the next visit.
          if (finished) dismissTour(storage())
          setPhase('closed')
        }}
      />
    )
  }
  return null
}

/** The button that restarts the tour; App puts it in the globe toolbar. */
export function TourButton(props: { onClick: () => void }) {
  return (
    <button className="tour-button" title="Show the guided tour of the site" onClick={props.onClick}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6.2 6.3a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="8" cy="11.6" r=".9" fill="currentColor" />
      </svg>
      Guided tour
    </button>
  )
}
