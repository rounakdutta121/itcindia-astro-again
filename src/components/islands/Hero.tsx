/**
 * Home page hero with the rotating slides (React island, client:load).
 * h1 is the home page H1 from the SEO sheet; primaryHref is resolved at build time.
 */
import { useEffect, useState } from 'react'
import { company, heroContent } from '../../data/content'

export function Hero({ h1 }: { h1: string; primaryHref?: string }) {
  // "Electrical Safety Testing Laboratory" from the SEO sheet
  // Two styled lines, same words: "Electrical Safety" / "Testing Laboratory"
  const cut = h1.search(/\sTesting\b/)
  const h1Lines = cut > 0 ? [h1.slice(0, cut), h1.slice(cut + 1)] : [h1, '']
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const slides = heroContent.slides
  const slide = slides[active]

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || paused) return

    const id = window.setInterval(() => {
      setActive((i) => (i + 1) % slides.length)
    }, 5500)

    return () => window.clearInterval(id)
  }, [paused, slides.length])

  const titleBody = (
    <>
      <span className="hero__title-line">{slide.line1}</span>{' '}
      <span className="hero__title-line hero__title-line--accent">
        {slide.line2}
      </span>
    </>
  )

  return (
    <section className="hero" id="top">
      <div className="hero__media">
        <div className="hero__slides">
          {slides.map((item, i) => (
            <div
              key={item.landscape}
              className={`hero__slide${i === active ? ' is-active' : ''}`}
            >
              <picture>
                <source
                  media="(max-width: 767px)"
                  srcSet={item.portrait}
                  width={1080}
                  height={1920}
                />
                <img
                  src={item.landscape}
                  alt={i === 0 ? 'Electrical safety testing laboratory at ITC India' : ''}
                  width={1920}
                  height={1080}
                  fetchPriority={i === 0 ? 'high' : 'low'}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </picture>
            </div>
          ))}
        </div>
        <div className="hero__veil" />
      </div>

      <div className="wrap hero__content">
        <p className="eyebrow hero__eyebrow">{heroContent.eyebrow}</p>
        {active === 0 ? (
          <h1 className="display hero__title" key={slide.landscape}>
            <span className="hero__title-line">{h1Lines[0]}</span>{' '}
            <span className="hero__title-line hero__title-line--accent">{h1Lines[1]}</span>
          </h1>
        ) : (
          <>
            <h1 className="sr-only">{h1}</h1>
            <p className="display hero__title" aria-live="polite" key={slide.landscape}>
              {titleBody}
            </p>
          </>
        )}
        <p className="hero__lede">{heroContent.lede}</p>
        <div className="hero__actions">
          <button type="button" className="btn btn-solid" data-open-quote>
            {heroContent.primaryCta}
          </button>
          <a className="btn btn-line hero__line" href={`tel:${company.phone}`}>
            {heroContent.secondaryCta}
          </a>
        </div>

        <div className="hero__dots">
          {slides.map((item, i) => (
            <button
              key={item.landscape}
              type="button"
              className={`hero__dot${i === active ? ' is-active' : ''}`}
              aria-label={`Show slide ${i + 1} of ${slides.length}`}
              aria-current={i === active ? 'true' : undefined}
              onClick={() => setActive(i)}
            />
          ))}
        </div>
        <button
          type="button"
          className="hero__pause"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>
    </section>
  )
}
