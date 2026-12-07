import { company } from './content'

export const saltHeroImage = {
  landscape: '/images/salt/hero-people.webp',
  portrait: '/images/salt/hero-people-portrait.webp',
}

export const saltLabImages = [
  '/images/salt/lab-1.webp',
  '/images/salt/lab-2.webp',
  '/images/salt/lab-3.webp',
  '/images/salt/lab-4.webp',
  '/images/salt/lab-5.webp',
  '/images/salt/lab-6.webp',
  '/images/salt/lab-7.webp',
  '/images/salt/lab-8.webp',
  '/images/salt/lab-9.webp',
  '/images/salt/lab-10.webp',
]

/** Main page copy — exact wording from the Salt Fog and Corrosion Testing document. */
export const saltPage = {
  intro: [
    'Salt Fog Test, which is also known as salt mist test or salt spray test is a standard testing procedure where the resistance against corrosion of the metallic parts of the equipment is tested. The test basically examines the strength of the protective layer coated upon the metal parts or the alloying, to check how long during the storage or in service period, the equipment can survive. The test is performed by exposing the target region to moist salt solutions in calculated amounts periodically until the respective tests suggest and noting the observed changes visually and functionally after the test.',
    'As salt fog testing is a common and popular approach, it is explained by various different standards focusing on their target specimen. Some tests are conducted individually while some are conducted as the sub-test of any standard environment standard.',
    'If you want to check how well your product resists corrosion and rust, feel free to reach us out @ITC India, the most efficient testing and calibration laboratory testing products since 2009. Incorporating the latest technical lab set-up, we have successfully achieved the milestone of (Y) happy and satisfied customers.',
  ],
  cta: 'Book your appointment now!',
  whyTitle: 'What does the Salt Fog Test actually do?',
  why: [
    'Salt Fog Test creates a replicated environment for the equipment under test, recording its response in terms of corrosion occurring. The aim is to check the time duration an equipment can withhold the salt laden environment during the service or storage period.',
    'The replicating environment is prepared by setting up a standard chamber for the test. The chamber needs to be properly vented and properly set up as per the standard method followed. In the chamber, the specimen is properly placed for the specified time duration and periodically a spray of salt solution (specified by referred standard) is sprayed to create a fog or mist like environment. This checks the strength of the protective coating on the specimen and when the test is completed, the condition is noted as in both visual and functional sense.',
  ],
  typesTitle: 'Types and Variations',
  typesIntro:
    'The base method for all the tests are the same and that is creating the environment by spraying salt solution. The variations are totally equipment and standard dependent. Some possible variations can be highlighted as:',
  typesList: [
    'Temperature of salt fog test chamber',
    'pH of the prepared salt solution',
    'Spraying method and time duration',
    'Salt solution concentration and composition.',
  ],
  afterTypes:
    'All the listed parameters are taken into account before conducting a specific test.',
  howTitle: 'How is Salt Fog Testing actually done?',
  howIntro:
    'The general method of conducting the salt spray test on a chosen equipment is performed by following the below steps.',
  howNote:
    'Note: the process below is a general guideline of testing, thus respective specifications are recommended to be referred before performing the test.',
  howSteps: [
    'Select the target specimen and prepare it for the test such that the specimen is in clean and unpacked condition with no moisture content before the testing.',
    'Prepare the salt solution using the recommended salt(s) in proper proportion.',
    'Set up the salt fog chamber in clean and ventilated condition with proper temperature ensuring that the set-up would not let the drops of salt solution accumulated on walls and ceiling come in contact with the equipment. Place the equipment in the chamber and properly angle it.',
    'Run the spray with the required standard for the specified time duration.',
    'Once the time is completed, remove the specimen from the chamber, treat it as the specification says and examine them visually and/or functionally.',
  ],
  howClose:
    'These steps frame the understanding of testing procedures. Exact parameters can be determined from the specification referred to.',
  standardsTitle: 'Popular Standards',
  standardsIntro: [
    'Since the salt fog test is one of the most efficient ways to check the resistivity of any alloying or protective coating against rusting and corrosion, it serves as a part of major internationally recognised standard tests.',
    'At ITC India, we help the customer with six major standards of salt fog test providing assistance with several other related tests. Our team of experts with years of experience in testing provide the best testing guidance and analysis support.',
  ],
  popularStandards: [
    { label: 'JSS 55555 (Test Number 9)', href: '/jss-55555-testing/' },
    { label: 'IEC 60068-2-11', href: '/salt-spray-testing/#standards' },
    { label: 'ASTM B117', href: '/salt-spray-testing/#standards' },
    { label: 'ISO 9227', href: '/metal-iso-9227-salt-spray-test/' },
    { label: 'ISO 16151', href: '/salt-spray-testing/#distinctions' },
    { label: 'ISO 11997-3', href: '/salt-spray-testing/#distinctions' },
    { label: 'ASTM G85', href: '/salt-spray-testing/#distinctions' },
    { label: 'ASTM B368 (CASS)', href: '/salt-spray-testing/#distinctions' },
    { label: 'QM-333' },
  ],
  distinctionsTitle: 'Distinctions:',
  distinctionsIntro:
    'At ITC India, we help the customer with six major standards of salt fog test providing assistance with several other related tests.',
  distinctions: [
    {
      title: 'JSS 55555 (Test Number 9)',
      href: '/jss-55555-testing/',
      text: 'Joint Service Specification number 55555 mentions the environmental tests mandatory for equipment used in defense service. Its Test Number-09 is about salt fog testing, with the objective to check the resistance against corrosion of components under test by replicating true salt laden moist environments. This standard incorporates multiple cyclic spraying methods along with a post-spray storage process. Once the test is conducted, the final and initial readings are compared.',
    },
    {
      title: 'IEC 60068-2-11',
      href: '/salt-spray-testing/#standards',
      text: 'This section of IEC 60068 talks about salt mist testing which is an essential environment test for electronic and electric components used in commercial or industrial purposes. The test simulates a moderately warm environment at 35°C introducing constant spraying of NaCl solution with a specific concentration to expose the equipment’s strength against the moist environment. The time duration is a specimen dependent factor and after the test, readings are checked.',
    },
    {
      title: 'ASTM B117',
      href: '/salt-spray-testing/#standards',
      text: 'ASTM B117 standard for salt testing is the first and oldest internationally recognised standard for salt testing which examines overall coating, metallic finishing and other protective measures specially for automotive electric products. Its continuous spraying method using a 5% w/w NaCl solution with specimen dependent time duration makes it an efficient method for corrosion testing. The test readings are calculated before and after the test, and during the test also if the standards suggest.',
    },
    {
      title: 'ISO 9227',
      href: '/metal-iso-9227-salt-spray-test/',
      text: 'International Organisation for Standardization 9227 provides procedural details along with appropriate apparatus and tools to perform salt spray testing on equipment to check the metallic and protective layer’s resistivity against corrosion. This standard is distinct from other standards as it involves three separate salt solutions NSS, AASS and CASS such that continuous spraying and post-test analysis including interim inspection and chamber’s corrosivity check with respect to reference panel.',
    },
    {
      title: 'ISO 16151 (Cyclic acidified salt spray)',
      href: '/salt-spray-testing/#standards',
      text: 'Two accelerated cyclic methods, A and B, with acidified salt spray, dry and wet phases. They compare metallic materials with or without corrosion protection, and reproduce outdoor salt and acid-rain corrosion better than the continuous NSS test.',
    },
    {
      title: 'ISO 11474 (Scab test)',
      href: '/salt-spray-testing/#standards',
      text: 'An accelerated outdoor test in which a 3% sodium chloride solution is sprayed intermittently on the test surface, simulating marine exposure. For organic coatings on metals, metallic coatings, chemical conversion coatings, and metals and their alloys.',
    },
    {
      title: 'ISO 11997-3 (Cyclic corrosion for automotive coatings)',
      href: '/salt-spray-testing/#standards',
      text: 'Combines temperature and humidity ramps with salt spray to create realistic corrosion patterns on coated automotive substrates — aluminium, steel and galvanised steel. It assesses creep from defined damage, surface and edge corrosion, flanges and gaps.',
    },
    {
      title: 'ISO 21746 (Galvanic corrosion of CFRP joints)',
      href: '/salt-spray-testing/#standards',
      text: 'Salt spray testing of bonded or fastened joints between carbon-fibre-reinforced plastics and metals, where the large galvanic potential difference can drive corrosion. Used in aircraft development and maintenance, repair and overhaul (MRO).',
    },
    {
      title: 'ISO 16701 (Humidity cycling with intermittent salt spray)',
      href: '/salt-spray-testing/#standards',
      text: 'Twice-weekly 6-hour exposure to a slightly acidified 1% NaCl solution, followed by controlled humidity cycling between 95% RH and 50% RH at 35 °C. For metals, metallic coatings, conversion coatings and organic coatings.',
    },
    {
      title: 'ISO 14993 (Cyclic salt mist, dry and wet)',
      href: '/salt-spray-testing/#standards',
      text: 'Cycles specimens through neutral salt mist, dry and wet conditions, which reproduces outdoor salt-contaminated corrosion better than continuous NSS.',
    },
    {
      title: 'ISO 21207 (Salt spray plus corrosive gases)',
      href: '/salt-spray-testing/#standards',
      text: 'Two methods combining ISO 9227 neutral salt spray with exposure to NO₂ and SO₂ at 95% RH and 25 °C. Used where chloride from marine air or road de-icing salt acts together with industrial or traffic pollution.',
    },
    {
      title: 'ASTM G85 (Modified salt spray, Annexes A1–A5)',
      href: '/swaat-testing/',
      text: 'A1 acetic acid salt spray, A2 cyclic acidified salt spray, A3 seawater acidified test (SWAAT), A4 SO₂ salt spray, and A5 dilute electrolyte cyclic fog-dry test (Prohesion).',
    },
    {
      title: 'ASTM D2059 (Zippers)',
      href: '/salt-spray-testing/#standards',
      text: 'Corrosion resistance of all types of zippers, and whether they still work after a set salt spray exposure.',
    },
    {
      title: 'ASTM B368 (CASS test)',
      href: '/salt-spray-testing/#standards',
      text: 'Copper-accelerated acetic acid salt spray for decorative copper/nickel/chromium or nickel/chromium coatings on steel, zinc alloys, aluminium alloys and plastics for severe service, and for anodised aluminium.',
    },
    {
      title: 'QM-333',
      text: 'QM-333 is the Telecommunication Engineering Centre (TEC) standard for environmental testing of radio transmission equipment. Its Test Number-09 covers salt corrosion (fog) testing, with the objective to check the suitability of equipment for use, storage or transport in salt laden atmospheres. The test uses a multi-salt sea water type solution applied in a cyclic manner, where two hours of spraying is followed by twenty two hours of damp heat storage at 35°C, repeated for three continuous cycles. Once the test is completed and the equipment has recovered, the final readings are compared with the initial readings.',
    },
  ],
  // Restored from the live page (Pre-Launch SEO Content Pack, Dec 2026)
  iso9227Title: 'ISO 9227 Salt Spray Test: NSS, AASS and CASS',
  iso9227Intro: 'ISO 9227 is the most widely used salt spray standard. It defines three test variants:',
  iso9227Rows: [
    ['NSS – Neutral Salt Spray', '5% ± 1% NaCl in demineralised water; pH measured and adjusted', '35 °C ± 2 °C', 'Metals and alloys, metallic coatings (anodic and cathodic), conversion coatings, anodic oxide coatings, organic coatings on metals'],
    ['AASS – Acetic Acid Salt Spray', 'NSS solution + glacial acetic acid to reach the specified pH', '35 °C ± 2 °C', 'Decorative copper + nickel + chromium or nickel + chromium coatings; anodic and organic coatings on aluminium'],
    ['CASS – Copper-Accelerated Acetic Acid Salt Spray', 'NSS solution + copper chloride dihydrate (0.26 g/L ± 0.01 g/L) + acetic acid', '50 °C ± 2 °C', 'Decorative coatings for severe service'],
  ],
  iso9227Note:
    'Any pH adjustment uses reagent-grade hydrochloric acid or glacial acetic acid to increase acidity, and sodium hydroxide or sodium bicarbonate to reduce it. All readings are recorded.',
  moreStandardsTitle: 'More Corrosion and Weathering Standards',
  moreStandards: [
    ['UV / water condensation weathering', 'ISO 11507, IEC 61345, EN 13523-10, ASTM D4587'],
    ['Moist SO₂ (Kesternich) tests', 'EN ISO 3231, ISO 6988, ASTM G87, ASTM G85 Practice A4, DIN 50018'],
    ['Other salt spray standards', 'NF X41-002, JIS Z 2371, IEC 60068-2-11, MIL-STD-810 Method 509, MIL-DTL-5541F'],
  ],
  faqTitle: 'FAQs',
  faqs: [
    {
      q: 'Why do I need Salt Fog Testing for my product?',
      a: 'If the product contains metallic components or even those components which readily react with atmospheric moisture, then in order to check its compatibility during the storage or service period, salt fog test is the most convenient and accurate measure.',
    },
    {
      q: 'Which is the most efficient laboratory to provide salt fog testing services based on international standards?',
      a: 'Working with the latest technical assistance, years of excellence in testing and calibration, ITC India is undoubtedly the perfect choice to get hassle-free services.',
    },
    {
      q: 'How does one standard differ from another in case of Salt Spray Testing?',
      a: 'Two separate standards in terms of salt spray test differ in terms of solution’s concentration and constitution, method of spraying and post-spray treatment. One can get a comparative analysis of multiple testing standards in our laboratory.',
    },
    {
      q: 'What can be the time duration for the tests to be conducted?',
      a: 'There is no fixed duration commonly accepted by all standards. Varying from 16 hours to 28 days with part-wise testing and certain procedures between the tests can extend the time duration.',
    },
    {
      q: 'How many standards are provided by ITC India Laboratory?',
      a: `We provide more than 20 salt spray, cyclic corrosion and related weathering standards. Also, there are multiple other things around the same test. So, to get the best service and technical support, feel comfortable to contact us @${company.phoneDisplay}`,
    },
    {
      q: 'How many hours of salt spray test equal one year of real-life exposure?',
      a: 'There is no reliable conversion. Salt spray hours do not translate directly into years of service, because real corrosion depends on climate, pollution, humidity cycles and maintenance. Salt spray tests are best used to compare coatings and check consistency against a specification. Cyclic tests such as ISO 16151, ISO 14993 or ASTM G85 come closer to outdoor behaviour than continuous NSS.',
    },
  ],
  whatsappHref: `https://wa.me/${company.whatsapp}`,
}

/** Lab-facing detail pages for the two PDFs supplied with the brief (original summaries). */
