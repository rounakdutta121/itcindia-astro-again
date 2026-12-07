/**
 * Runs on every page (loaded by layouts/BaseLayout.astro).
 * The layout marks long article pages with data-article. UI/UX big works (Dec 2026): Lenis smooth
 * scrolling is removed everywhere (native scrolling), and GSAP is loaded only on the pages that are
 * not articles (home and the hand-designed pages). Article pages load no animation library at all.
 */
import { initImageZoom } from './image-zoom'
import { captureMarketingAttribution, getMarketingAttribution, hasGclid } from '../lib/attribution'
import { postLeadEvent } from '../lib/appsScript'

const site = document.querySelector<HTMLElement>('.site')
if (site) {
  if (site.hasAttribute('data-article')) {
    // Same end state the old "lite" motion gave: background patterns on, no animation
    site.querySelectorAll('.factory-bg').forEach((section) => section.classList.add('is-pattern-on'))
  } else {
    void import('./page-motion').then(({ initPageMotion }) => initPageMotion(site))
  }
}

captureMarketingAttribution()
initImageZoom()

// Floating "back to top" button (shows after about 1.5 screens of scrolling)
const topBtn = document.querySelector<HTMLButtonElement>('.fab__btn--top')
if (topBtn) {
  const onScroll = () => {
    const on = window.scrollY > window.innerHeight * 1.5
    topBtn.classList.toggle('is-on', on)
    topBtn.tabIndex = on ? 0 : -1
  }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
}

// One "Contact" button opens Call / Email / WhatsApp (UI/UX quick wins, Dec 2026)
const fabToggle = document.querySelector<HTMLButtonElement>('.fab__toggle')
const fabMenu = document.getElementById('fab-menu')
if (fabToggle && fabMenu) {
  const setOpen = (open: boolean) => {
    fabToggle.setAttribute('aria-expanded', String(open))
    fabMenu.hidden = !open
  }
  fabToggle.addEventListener('click', () => setOpen(fabMenu.hidden))
  document.addEventListener('click', (e) => {
    if (!fabMenu.hidden && e.target instanceof Node && !fabToggle.closest('.fab')?.contains(e.target)) setOpen(false)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !fabMenu.hidden) {
      setOpen(false)
      fabToggle.focus()
    }
  })
}

/**
 * Call / email / WhatsApp FAB clicks → SEO email only when gclid is present
 * (handled by Apps Script ITC-Lead-Router.gs).
 */
document.addEventListener(
  'click',
  (e) => {
    const t = e.target
    if (!(t instanceof Element)) return
    const a = t.closest('a')
    if (!(a instanceof HTMLAnchorElement)) return

    let button: 'call' | 'email' | 'whatsapp' | null = null
    if (a.classList.contains('fab__btn--call') || a.href.startsWith('tel:')) button = 'call'
    else if (a.classList.contains('fab__btn--mail') || a.href.startsWith('mailto:')) button = 'email'
    else if (a.classList.contains('fab__btn--wa') || /wa\.me|whatsapp/i.test(a.href)) button = 'whatsapp'
    if (!button) return
    // Only the floating contact actions and the mobile bottom bar
    // (avoid every tel: in article body flooding SEO inbox)
    if (!a.classList.contains('fab__btn') && !a.classList.contains('mbar__link')) return
    if (!hasGclid()) return

    const attribution = getMarketingAttribution()
    void postLeadEvent({
      event: 'click',
      button,
      page: window.location.href,
      attribution,
    }).catch(() => {
      /* non-blocking */
    })
  },
  true,
)
