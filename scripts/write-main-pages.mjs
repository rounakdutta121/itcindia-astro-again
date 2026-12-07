#!/usr/bin/env node
/**
 * Writes the text of three main pages that had no text on the new site, from the SEO handover doc
 * ("Products page", "Contact page", "Customer support"). [confirm] items from the doc (office
 * hours, report verification, a separate support email) are left out until ITC confirms them.
 *
 *   node scripts/write-main-pages.mjs
 */
import fs from 'node:fs'
import { packFileForPath, writeFileRetry } from './lib/site.mjs'

const PHONE = '<a href="tel:+919316473033">+91 93164 73033</a>'
const EMAIL = '<a href="mailto:info@itcindia.org">info@itcindia.org</a>'

const TEXTS = {
  '/contact-us/': `<p>Talk to our test engineers about your product. Share the product name, the standard (if known) and the target market, and we'll reply with the scope, timeline and a quotation.</p>
<h2>ITC India Pvt Ltd</h2>
<p>Plot No. 146, JLPL Industrial Area, Sector 82, Mohali, Punjab 160062, India</p>
<ul>
<li>Phone and WhatsApp: ${PHONE}</li>
<li>Email: ${EMAIL}</li>
</ul>
<h2>Send a testing inquiry</h2>
<p>For a quotation, send us your product details on the <a href="/inquiry/">testing inquiry page</a>, or email them with the datasheet to ${EMAIL}.</p>
<h2>Other help</h2>
<ul>
<li><a href="/customer-support/">Customer support</a>: test report copies, sample status, invoices and changes to an ongoing job</li>
<li><a href="/jobs/">Careers at ITC India</a></li>
</ul>`,
  '/products/': `<p>ITC India tests a wide range of electrical, electronic, medical and industrial products at our NABL-accredited lab in Mohali. Find your product family below to see the standards and tests that apply.</p>
<h2>Product families we test</h2>
<ul>
<li><a href="/household-equipment-testing/">Household and kitchen appliances</a></li>
<li><a href="/electrical-safety-testing-for-lighting-products/">Lighting and LED products</a></li>
<li><a href="/iec-60601-testing/">Medical electrical equipment</a></li>
<li><a href="/electronic-testing/">IT, AV and telecom equipment</a></li>
<li><a href="/battery-testing/">Batteries</a></li>
<li>Cables, glands, conduits and cable trays: <a href="/cable-gland-testing/">cable gland testing</a> and <a href="/cable-tray-testing-laboratory/">cable tray testing</a></li>
<li><a href="/ip-testing-laboratory-india/">Enclosures and IP-rated products</a></li>
<li><a href="/photovoltatc-pv-modules-testing/">Solar PV modules, inverters and cables</a></li>
<li><a href="/machinery-equipment-testing-2/">Machinery, motors and robots</a></li>
<li><a href="/iec-61010-testing-lab/">Laboratory and measuring equipment</a></li>
<li>Defence and railway equipment: <a href="/vibration-testing/">vibration testing</a> and <a href="/iec-60571-testing-services-india/">IEC 60571 railway electronics testing</a></li>
<li><a href="/packaging/">Packaging</a></li>
<li><a href="/face-mask-testing-lab/">PPE (masks, gloves, gowns)</a></li>
</ul>
<p>Can't find your product? See <a href="/services/">all testing services A–Z</a>, or call ${PHONE} and we will confirm the right standard.</p>`,
  '/customer-support/': `<p>Already working with us? For test report copies, sample status, invoices or changes to an ongoing job, contact our customer support team with your job or report number.</p>
<ul>
<li>Phone and WhatsApp: ${PHONE}</li>
<li>Email: ${EMAIL}</li>
</ul>
<h2>Frequently asked questions</h2>
<h3>How do I check my sample status?</h3>
<p>Call or WhatsApp ${PHONE}, or email ${EMAIL}, with your job number. We will tell you where your sample is in testing and when to expect the report.</p>
<h3>How do I get a copy of my test report?</h3>
<p>Email ${EMAIL} with the report number and your company name, and we will send you a copy.</p>
<p>New project? Send a <a href="/inquiry/">testing inquiry</a> or see our <a href="/contact-us/">contact details</a>.</p>`,
}

for (const [urlPath, html] of Object.entries(TEXTS)) {
  const file = packFileForPath(urlPath)
  const page = JSON.parse(fs.readFileSync(file, 'utf8'))
  page.contentHtml = html
  page.contentSource = 'SEO handover doc (main page texts) via scripts/write-main-pages.mjs'
  page.ok = true
  delete page.seoOnly
  writeFileRetry(file, JSON.stringify(page, null, 2))
  console.log(urlPath, html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, 'words')
}
