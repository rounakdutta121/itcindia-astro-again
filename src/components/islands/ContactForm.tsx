/**
 * Home / contact / quote-modal form. Posts to /api/contact and redirects to /thank-you/
 * for Google Ads conversion tracking (GO-LIVE check #1 + #2).
 */
import { useState, type SubmitEvent } from 'react'
import { company, contactSection, services } from '../../data/content'
import { goToThankYou, submitEnquiry } from '../../lib/submitEnquiry'
import { isValidServiceId } from '../../lib/quoteService'

type Props = {
  /** Prefix for field ids when more than one form is on the page (e.g. modal). */
  idPrefix?: string
  /** Pre-selected Testing category (services[].id). Empty = visitor chooses. */
  defaultService?: string
  /** Called after a successful submit, before thank-you redirect. */
  onSuccess?: () => void
  className?: string
}

export function ContactForm({
  idPrefix = 'c',
  defaultService = '',
  onSuccess,
  className = 'contact__form',
}: Props) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const serviceDefault = isValidServiceId(defaultService) ? defaultService : ''

  const onSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setPending(true)
    const form = e.currentTarget
    const data = new FormData(form)
    try {
      await submitEnquiry({
        type: 'quote',
        name: String(data.get('name') || ''),
        company: String(data.get('company') || ''),
        email: String(data.get('email') || ''),
        phone: String(data.get('phone') || ''),
        service: String(data.get('service') || ''),
        details: String(data.get('details') || ''),
        website: String(data.get('website') || ''),
      })
      onSuccess?.()
      goToThankYou()
    } catch (err) {
      setPending(false)
      setError(err instanceof Error ? err.message : 'Could not send. Please email info@itcindia.org.')
    }
  }

  const id = (name: string) => `${idPrefix}-${name}`

  return (
    <form className={className} onSubmit={onSubmit}>
      {/* honeypot */}
      <input
        className="hp"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <div className="contact__fields">
        <div className="field">
          <label htmlFor={id('name')}>Name</label>
          <input id={id('name')} name="name" required placeholder="Full name" />
        </div>
        <div className="field">
          <label htmlFor={id('company')}>Company</label>
          <input id={id('company')} name="company" required placeholder="Company name" />
        </div>
        <div className="field">
          <label htmlFor={id('email')}>Email</label>
          <input id={id('email')} name="email" type="email" required placeholder="you@company.com" />
        </div>
        <div className="field">
          <label htmlFor={id('phone')}>Mobile</label>
          <input id={id('phone')} name="phone" type="tel" required placeholder={company.phoneDisplay} />
        </div>
        <div className="field">
          <label htmlFor={id('service')}>Testing category</label>
          <select id={id('service')} name="service" required defaultValue={serviceDefault}>
            <option value="" disabled>
              Select a category
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor={id('details')}>Product and standard</label>
        <textarea
          id={id('details')}
          name="details"
          required
          placeholder="Product type, target standard and market..."
        />
      </div>
      <button className="btn btn-solid" type="submit" disabled={pending}>
        {pending ? 'Sending…' : contactSection.submit}
      </button>
      {error ? <p className="contact__note">{error}</p> : null}
    </form>
  )
}
