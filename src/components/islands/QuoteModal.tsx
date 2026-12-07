/**
 * Site-wide “Get a Quote” modal. Opens from nav / quote strips / CTAs that point at
 * /contact-us/ (or [data-open-quote]). Prefills Testing category from the current page
 * except on home, about-us, and contact-us.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ContactForm } from './ContactForm'
import { withSlash } from '../../lib/site'

type Props = {
  /** Service id for this page ('' on home / about / contact). */
  defaultService?: string
}

function isQuoteTrigger(el: Element): boolean {
  if (el instanceof HTMLElement && el.hasAttribute('data-open-quote')) return true
  if (!(el instanceof HTMLAnchorElement)) return false
  try {
    const url = new URL(el.href, window.location.origin)
    const path = withSlash(url.pathname)
    if (path !== '/contact-us/') return false
  } catch {
    return false
  }
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
  if (/quote|inquiry|enquire|book a test|book an appointment|plan a lab visit/.test(text)) {
    return true
  }
  // Nav CTA and common button classes without relying on exact copy
  if (el.classList.contains('nav__cta')) return true
  return false
}

export function QuoteModal({ defaultService = '' }: Props) {
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  const close = useCallback(() => setOpen(false), [])
  const openModal = useCallback(() => setOpen(true), [])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target
      if (!(target instanceof Element)) return
      const trigger = target.closest('a, button, [data-open-quote]')
      if (!trigger || !isQuoteTrigger(trigger)) return
      e.preventDefault()
      e.stopPropagation()
      openModal()
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [openModal])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const root = dialogRef.current
    const focusable = root?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    focusable?.focus()
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="quote-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      ref={dialogRef}
    >
      <button type="button" className="quote-modal__backdrop" aria-label="Close quote form" onClick={close} />
      <div className="quote-modal__panel" data-lenis-prevent>
        <header className="quote-modal__head">
          <div>
            <p className="quote-modal__eyebrow">ITC India</p>
            <h2 id={titleId} className="quote-modal__title">
              Get a Testing Quote
            </h2>
            <p className="quote-modal__lede">
              Tell us the product and target market. Our engineers reply with the right standards, a
              timeline and a price.
            </p>
          </div>
          <button type="button" className="quote-modal__close" aria-label="Close" onClick={close}>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </header>
        <ContactForm
          idPrefix="quote-modal"
          defaultService={defaultService}
          onSuccess={close}
          className="contact__form quote-modal__form"
        />
      </div>
    </div>
  )
}
