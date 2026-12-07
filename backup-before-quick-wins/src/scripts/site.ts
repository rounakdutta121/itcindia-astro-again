/**
 * Runs on every page (loaded by layouts/BaseLayout.astro).
 * The layout marks long article pages with data-article: they keep native scrolling and the
 * light motion only (Lenis + heavy motion was janky there on the React site too).
 */
import { initPageMotion } from './page-motion'
import { initSmoothScroll } from './smooth-scroll'
import { captureMarketingAttribution, getMarketingAttribution, hasGclid } from '../lib/attribution'
import { postLeadEvent } from '../lib/appsScript'

const site = document.querySelector<HTMLElement>('.site')
if (site) {
  const isArticle = site.hasAttribute('data-article')
  if (!isArticle) initSmoothScroll()
  initPageMotion(site, { lite: isArticle })
}

captureMarketingAttribution()

// Floating "back to top" button
const topBtn = document.querySelector<HTMLButtonElement>('.fab__btn--top')
if (topBtn) {
  const onScroll = () => {
    const on = window.scrollY > 420
    topBtn.classList.toggle('is-on', on)
    topBtn.tabIndex = on ? 0 : -1
  }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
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
    // Only FAB contact actions (avoid every tel: in article body flooding SEO inbox)
    if (!a.classList.contains('fab__btn')) return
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
