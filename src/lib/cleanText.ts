/**
 * Sitewide task S4: the WordPress line "Thank you for reading this post, don't forget to
 * subscribe!" must not appear anywhere. The Step 2 import removes it from imported text;
 * this removes it from older scraped fields (description, sections) at render time.
 * lib/prose.ts applies the same pattern to imported page text (contentHtml).
 */
export const WP_BOILERPLATE = /\s*thank you for reading this post,?(?:\s*don.?t forget(?: to subscribe!?)?)?(?:…|\.{3})?(?:\s*read more\+?)?\s*/gi

export function stripBoilerplate(text: string) {
  return text.replace(WP_BOILERPLATE, ' ').replace(/\s{2,}/g, ' ').trim()
}
