export const siteFooter = {
  about: [
  "ITC India is a NABL-accredited testing and calibration laboratory in Mohali, Punjab.",
  "Send the product name, the standard and the target market. We reply with the scope, the timeline and the testing charges."
],
  // No longer shown in the footer (UI/UX quick wins, Dec 2026); kept for FooterInquiryForm.
  inquiry: {
    title: "Inquiry for Testing & Certification",
    fields: ["Name","Email","Phone/Mobile","City","Message"],
  },
  // Footer column with the 12 testing categories (replaces the inquiry form)
  services: {
    title: "Testing Services",
    allLabel: "All testing services A–Z",
    allHref: "/services/",
  },
  subscribe: {
    title: "Subscribe",
    placeholder: "Email Address",
  },
  contact: {
    title: "Contact Us",
    company: 'ITC India Pvt Ltd.',
    address: 'Plot No. 146, JLPL Industrial Area, Sector 82, Mohali, Punjab,160062',
    phoneDisplay: '+91 93164 73033',
    phoneHref: 'tel:+919316473033',
    email: 'info@itcindia.org',
  },
  footerMenu: [
  {
    "label": "Home",
    "href": "/"
  },
  {
    "label": "About Us",
    "href": "/about-us/"
  },
  {
    "label": "Testing Services",
    "href": "/services/"
  },
  {
    "label": "Blog",
    "href": "/blog/"
  },
  {
    "label": "Privacy Policy",
    "href": "/privacy-policy/"
  }
] as { label: string; href: string }[],
} as const
