/**
 * Footer inquiry + subscribe forms. Posts to /api/contact and redirects to /thank-you/.
 */
import { useState, type SubmitEvent } from 'react'
import { goToThankYou, submitEnquiry } from '../../lib/submitEnquiry'

export function FooterInquiryForm() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onInquiry = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setPending(true)
    const data = new FormData(e.currentTarget)
    try {
      await submitEnquiry({
        type: 'inquiry',
        name: String(data.get('name') || ''),
        email: String(data.get('email') || ''),
        phone: String(data.get('phone') || ''),
        city: String(data.get('city') || ''),
        message: String(data.get('message') || ''),
        website: String(data.get('website') || ''),
      })
      goToThankYou()
    } catch (err) {
      setPending(false)
      setError(err instanceof Error ? err.message : 'Could not send. Please email info@itcindia.org.')
    }
  }

  return (
    <form className="footer__form" onSubmit={onInquiry}>
      <input
        className="hp"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <input name="name" type="text" placeholder="Name" required />
      <input name="email" type="email" placeholder="Email" required />
      <input name="phone" type="tel" placeholder="Phone/Mobile" />
      <input name="city" type="text" placeholder="City" />
      <textarea name="message" placeholder="Message" rows={3} required />
      <button className="btn btn-solid" type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Send inquiry'}
      </button>
      {error ? <p className="footer__note">{error}</p> : null}
    </form>
  )
}

export function FooterSubscribeForm({ placeholder }: { placeholder: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubscribe = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setPending(true)
    const email = String(new FormData(e.currentTarget).get('email') || '')
    try {
      await submitEnquiry({
        type: 'subscribe',
        email,
        website: String(new FormData(e.currentTarget).get('website') || ''),
      })
      goToThankYou()
    } catch (err) {
      setPending(false)
      setError(err instanceof Error ? err.message : 'Could not subscribe. Please email info@itcindia.org.')
    }
  }

  return (
    <form className="footer__form footer__form--subscribe" onSubmit={onSubscribe}>
      <input
        className="hp"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <input name="email" type="email" placeholder={placeholder} required />
      <button className="btn btn-solid" type="submit" disabled={pending}>
        {pending ? 'Sending…' : 'Subscribe'}
      </button>
      {error ? <p className="footer__note">{error}</p> : null}
    </form>
  )
}
