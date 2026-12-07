/**
 * Tap / click to enlarge article images (UI/UX big works #32, Dec 2026).
 * Scanned tables and diagrams are often shown smaller than their real size, mostly on phones.
 * An image becomes zoomable only when it is shown at least 20% smaller than its own pixel size.
 * WordPress "link to the image file" anchors open the same viewer instead of the bare file.
 * Nothing in the page markup or text changes; without JavaScript the page works as before.
 */

const SCOPE = '.migrated-article__main img, .atex-fig img, .vib-intro__media img, .salt-intro__plate img'
const IMAGE_FILE = /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i

let overlay: HTMLDivElement | null = null
let overlayImg: HTMLImageElement | null = null
let returnFocus: HTMLElement | null = null

function imageLink(img: HTMLImageElement) {
  const a = img.closest('a')
  return a && IMAGE_FILE.test(a.getAttribute('href') || '') ? a : null
}

function markZoomable(img: HTMLImageElement) {
  const a = img.closest('a')
  if (a && !imageLink(img)) return // a normal link: clicking must keep going to that page
  const shown = img.getBoundingClientRect().width
  const big = img.naturalWidth >= 300 && shown > 0 && img.naturalWidth > shown * 1.2
  const zoomable = big || Boolean(imageLink(img))
  img.classList.toggle('zoomable', zoomable)
  if (!a) {
    if (zoomable) {
      img.tabIndex = 0
      img.setAttribute('role', 'button')
      img.setAttribute('aria-label', `Enlarge image${img.alt ? `: ${img.alt}` : ''}`)
    } else if (img.getAttribute('role') === 'button') {
      img.removeAttribute('tabindex')
      img.removeAttribute('role')
      img.removeAttribute('aria-label')
    }
  }
}

function close() {
  if (!overlay || overlay.hidden) return
  overlay.hidden = true
  document.documentElement.style.overflow = ''
  document.documentElement.classList.remove('img-zoom-open')
  returnFocus?.focus({ preventScroll: true })
}

function open(src: string, alt: string, from: HTMLElement) {
  if (!overlay) {
    overlay = document.createElement('div')
    overlay.className = 'img-zoom'
    overlay.hidden = true
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.setAttribute('aria-label', 'Enlarged image')
    overlay.innerHTML =
      '<button type="button" class="img-zoom__close" aria-label="Close enlarged image">×</button>' +
      '<figure class="img-zoom__figure"><img class="img-zoom__img" alt="" decoding="async"></figure>'
    overlayImg = overlay.querySelector('img')
    overlay.addEventListener('click', close)
    document.body.appendChild(overlay)
  }
  returnFocus = from
  overlayImg!.src = src
  overlayImg!.alt = alt
  overlay.hidden = false
  document.documentElement.style.overflow = 'hidden'
  document.documentElement.classList.add('img-zoom-open')
  overlay.querySelector<HTMLButtonElement>('.img-zoom__close')?.focus({ preventScroll: true })
}

export function initImageZoom() {
  const imgs = () => Array.from(document.querySelectorAll<HTMLImageElement>(SCOPE))
  if (!imgs().length) return

  const check = (img: HTMLImageElement) => {
    if (img.complete && img.naturalWidth) markZoomable(img)
    else img.addEventListener('load', () => markZoomable(img), { once: true })
  }
  imgs().forEach(check)

  let t = 0
  window.addEventListener('resize', () => {
    window.clearTimeout(t)
    t = window.setTimeout(() => imgs().forEach(check), 200)
  })

  const activate = (e: Event) => {
    const target = e.target
    if (!(target instanceof HTMLImageElement) || !target.matches(SCOPE) || !target.classList.contains('zoomable')) return
    e.preventDefault()
    const link = imageLink(target)
    open(link ? link.href : target.currentSrc || target.src, target.alt, link || target)
  }

  document.addEventListener('click', activate)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close()
    if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLImageElement) activate(e)
  })
}
