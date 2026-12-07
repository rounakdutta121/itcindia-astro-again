import { company } from './content'

export const atexHeroImage = {
  landscape: '/images/page-heroes/atex-testing-certification.webp',
  portrait: '/images/page-heroes/atex-testing-certification-portrait.webp',
}

export const atexLabImages = {
  spray: '/wp-content/uploads/2024/07/image-2.webp',
  enclosure: '/images/page-heroes/atex-testing-certification.webp',
  chamber: '/wp-content/uploads/2024/07/image-4.webp',
  lab: '/wp-content/uploads/2024/07/image-5.webp',
}

/**
 * Diagrams and tables restored from the live ATEX page (Pre-Launch SEO Content Pack, Dec 2026).
 * The live page had these 9 images with empty alt text; the alt texts below describe each one.
 * image.webp (zones/EPL screenshot with an "Activate Windows" watermark) is replaced by the eplZones /
 * eplLevels tables; image-9.webp (third-party NFPA chart) is not used.
 */
export const atexDiagrams = {
  eplTitle: 'Relationship Between Zones and Equipment Protection Levels (EPL)',
  eplZones: [
    ['Zone 0 (gas)', 'Ga'],
    ['Zone 1 (gas)', 'Ga or Gb'],
    ['Zone 2 (gas)', 'Ga, Gb or Gc'],
    ['Zone 20 (dust)', 'Da'],
    ['Zone 21 (dust)', 'Da or Db'],
    ['Zone 22 (dust)', 'Da, Db or Dc'],
  ],
  eplLevels: [
    ['Ga / Da', 'Very high'],
    ['Gb / Db', 'High'],
    ['Gc / Dc', 'Normal'],
  ],
  general: {
    src: '/wp-content/uploads/2024/07/image-1.webp',
    alt: 'IEC 60079-0 general requirements standard for Ex equipment with the Ex symbol',
    caption: 'IEC 60079-0 · general requirements for all Ex equipment',
  },
  protection: [
    { src: '/wp-content/uploads/2024/07/image-3.webp', alt: 'Flameproof Ex d enclosure with a bolted flanged cover', caption: 'Ex d · flameproof enclosure' },
    { src: '/wp-content/uploads/2024/07/image-4.webp', alt: 'Flameproof Ex d enclosure in a Zone 1 gas area connected through cable glands to a non-Ex enclosure in the safe area', caption: 'Ex d · cable gland entry from Zone 1 to the safe area' },
    { src: '/wp-content/uploads/2024/07/image-5.webp', alt: 'Increased safety Ex e enclosure: no sparking equipment inside and controlled heat dissipation', caption: 'Ex e · no sparking parts, controlled heat' },
    { src: '/wp-content/uploads/2024/07/image-6.webp', alt: 'Ex e increased safety protection symbol', caption: 'Ex e · increased safety symbol' },
    { src: '/wp-content/uploads/2024/07/image-7.webp', alt: 'Intrinsic safety Ex i principle: limited energy between safe-area apparatus and field apparatus cannot ignite a gas/air mixture', caption: 'Ex i · energy too low to ignite the gas' },
    { src: '/wp-content/uploads/2024/07/image-8.webp', alt: 'Intrinsic safety barrier between simple apparatus in the hazardous area and the control room', caption: 'Ex i · intrinsic safety barrier' },
  ],
  certification: [
    { src: '/wp-content/uploads/2024/07/image-10-1024x825.webp', alt: 'ATEX conformity assessment routes by equipment group and category: EU-type examination, production QA and internal production control', caption: 'ATEX · conformity assessment routes by equipment category' },
    { src: '/wp-content/uploads/2024/07/image-11.webp', alt: 'IECEx certification process: ExTR test report, QAR audit and IECEx Certificate of Conformity', caption: 'IECEx · from test report (ExTR) and QA audit (QAR) to certificate' },
  ],
}

/** Handcrafted ATEX page copy — structured from the live WordPress guide. */
export const atexPage = {
  lede: 'Get reliable ATEX certification in India for explosion-protected equipment. Ensure safety, compliance and global access with expert testing at affordable cost.',
  cta: 'Book Ex equipment testing',
  whatsappHref: company.whatsappHref,

  introTitle: 'What are Ex equipment?',
  intro: [
    'Ex equipment is specially designed and tested explosion-proof electrical equipment for applications in hazardous locations. It is designed to reliably prevent contact between an explosive atmosphere and ignition sources and thus preclude explosions.',
    'In India, PESO Rule 102 of the Petroleum Rules, 2002 lays down that no electrical wiring shall be installed and no electrical apparatus shall be used in a petroleum refinery, storage installation, storage shed, service station or any other place where petroleum is refined, blended, stored, loaded/filled or unloaded unless it is approved by the Chief Controller of Explosives. Electrical equipment used in a hazardous area covered under the Petroleum Rules, 2002 therefore requires approval from the Chief Controller of Explosives.',
  ],

  zonesTitle: 'Zones and equipment protection levels',
  zonesIntro:
    'Hazardous areas are classified by how often a flammable atmosphere is present. Matching the zone to the right Equipment Protection Level (EPL) is the starting point for Ex design and testing.',
  zones: [
    {
      code: 'Zone 0 / 20',
      hours: '≥ 1000 hrs',
      label: 'Continual presence',
      text: 'That part of a hazardous area in which a flammable atmosphere is continually present or present for long periods.',
    },
    {
      code: 'Zone 1 / 21',
      hours: '10–1000 hrs',
      label: 'Likely in normal operation',
      text: 'That part of a hazardous area in which a flammable atmosphere is likely to occur in normal operation.',
    },
    {
      code: 'Zone 2 / 22',
      hours: '1–10 hrs',
      label: 'Not likely / short period',
      text: 'That part of a hazardous area in which a flammable atmosphere is not likely to occur in normal operation and, if it occurs, will exist for a short period.',
    },
  ],

  facilityTitle: 'Ex testing facility at ITC India',
  facility: [
    'ITC India has developed a testing facility for Ex electrical and non-electrical equipment in accordance with EN harmonized standards as well as IEC/IS standards.',
    'EN/IEC/IS 60079-0 provides general requirements for the design, construction, testing and marking of electrical equipment and components intended for use in explosive gas atmospheres. It is necessary for every Ex product as the foundational standard, but it cannot be used alone — it works with the broader EN 60079 series for the chosen type of protection.',
  ],
  foundation: {
    title: 'EN/IEC/IS 60079-0 — General requirements',
    code: 'EN/IEC/IS 60079-0',
    note: 'Type of tests under EN/IEC/IS 60079-0 (* marks tests commonly applied in Ex programmes)',
    headers: ['S.No.', 'Clause', 'Type of Test / Inspection'],
    rows: [
      ['1', '6.3', 'Opening time test *'],
      ['2', '6.3', 'Capacitance discharge timing test *'],
      ['3', '17.2.1', 'Ingress Protection – IP Code 1X-2X – Protected Against Solid foreign objects on ventilation openings *'],
      ['4', '26.4.2', 'Resistance to impact *'],
      ['5', '26.4.3', 'Drop test *'],
      ['6', '26.4.5', 'Degree of protection (IP) by enclosures – dust test *'],
      ['7', '26.4.5', 'Degree of protection (IP) by enclosures – water test *'],
      ['8', '26.5.1', 'Temperature measurement tests *'],
      ['9', '26.5.2', 'Thermal shock test *'],
      ['10', '26.5.3', 'Small component ignition test (Group I and Group II)'],
      ['11', '26.6', 'Torque test for bushings *'],
      ['12', '26.8', 'Thermal endurance to heat *'],
      ['13', '26.9', 'Thermal endurance to cold *'],
      ['14', '26.10', 'Resistance to UV light'],
      ['15', '26.11', 'Resistance to chemical agents for Group I equipment *'],
      ['16', '26.12', 'Earth continuity *'],
      ['17', '26.13', 'Surface resistance test of parts of parts of enclosures of non-metallic materials *'],
      ['18', '26.14', 'Measurement of capacitance *'],
      ['19', '26.15', 'Verification of ratings of ventilating fans'],
      ['20', '26.16', 'Alternative qualification of elastomeric sealing O-rings'],
      ['21', '26.17', 'Transferred charge test *'],
      ['22', 'A.3.1', 'Tests of clamping of non-armoured and braided cables *'],
      ['23', 'A.3.2', 'Tests of clamping of armoured cables *']
    ],
  },

  protectionTitle: 'Types of protection we test',
  protectionIntro:
    'Each Ex mark defines how ignition is prevented. ITC India tests against the construction and type-test requirements for the methods below.',
  protections: [
    {
      mark: 'Ex d',
      standard: 'EN 60079-1',
      title: 'Flameproof enclosures',
      summary:
        'An enclosure in which the parts which can ignite an explosive atmosphere are placed and which can withstand the pressure developed during an internal explosion of an explosive mixture, and which prevents the transmission of the explosion to the explosive atmosphere surrounding the enclosure.',
      meta: 'Zones 1, 2, 21, 22 · Gas groups IIC, IIB and IIA',
      note: 'Can be used in Zone 0 and Zone 20 for catalytic sensors of portable gas detectors.',
    },
    {
      mark: 'Ex e',
      standard: 'EN 60079-7',
      title: 'Increased safety',
      summary:
        'A protection method in which increased measures are taken to prevent the possibility of excessive heat, arcs or sparks occurring on internal or external parts of the apparatus in normal operation.',
      meta: 'Zones 1 and 2 · Typical ambient −20 °C to +40 °C unless otherwise marked',
      note: '',
    },
    {
      mark: 'Ex i',
      standard: 'EN 60079-11',
      title: 'Intrinsic safety',
      summary:
        'A type of protection based on the restriction of electrical energy within apparatus and interconnecting wiring exposed to the potentially explosive atmosphere to a level below that which can cause ignition by either sparking or heating effects. Used for very low power applications such as control and instrumentation circuits.',
      meta: 'Low-power control and instrumentation',
      note: '',
    },
    {
      mark: 'Ex',
      standard: 'EN 80079-36',
      title: 'Non-electrical Ex equipment',
      summary:
        'Basic method and requirements for design, construction, testing and marking of non-electrical Ex equipment, Ex components, protective systems, devices and assemblies for use in explosive atmospheres.',
      meta: 'Non-electrical equipment for explosive atmospheres',
      note: '',
    },
  ],

  certsTitle: 'Certification routes we support',
  certsIntro:
    'Choose the route that matches your target market — Europe, international trade, or Indian hazardous-area approval.',
  certs: [
    {
      index: '01',
      title: 'ATEX certification',
      market: 'European Economic Area',
      text: 'ATEX refers to the EU regulations and directives for equipment and protective systems intended for use in potentially explosive atmospheres. The name comes from the French “ATmosphères EXplosibles”. ATEX certification is mandatory to place Ex equipment on the European market.',
    },
    {
      index: '02',
      title: 'IECEx certification',
      market: 'Global / multi-market',
      text: 'IECEx is the IEC System for Certification to Standards Relating to Equipment for Use in Explosive Atmospheres. It promotes uniform conformity with international Ex standards and eases trade across countries and regions.',
    },
    {
      index: '03',
      title: 'PESO certification',
      market: 'India',
      text: 'PESO (Petroleum and Explosives Safety Organisation) certification is the Indian regulatory requirement for equipment and materials used in petroleum and explosive environments. The process evaluates compliance with relevant Indian standards for safety, quality and performance.',
      linkHref: 'https://peso.gov.in/web/updates/procedure-approval-ex-electrical-equipment',
      linkLabel: 'PESO Ex electrical equipment approval procedure',
    },
  ],

  productsTitle: 'Who can avail certification',
  productsIntro: 'Typical Ex products and assemblies brought to ITC India for testing and certification support:',
  products: [
    'Cable glands',
    'Automatic Lubricator',
    'Electric Pumps',
    'Motors',
    'Fans',
    'Blowers',
    'Mechanical Brakes',
    'Gears',
    'Valves',
    'HVAC',
    'Chillers',
    'Storage Cabinets',
    'Junction Boxes',
    'Empty Panels',
    'Plugs & Socket Outlets',
    'Flame Arrestors',
    'Spark Arresters',
    'Transmitters',
    'Thermocouples',
    'RTDs',
    'Load cells / barriers',
    'Machines',
    'Non-electrical assemblies',
  ],

  standardsTitle: 'Key standards in scope',
  standards: [
    {
      code: 'EN/IEC/IS 60079-0',
      label: 'Explosive atmospheres — Part 0: Equipment — General requirements',
      href: '/explosion-proof-test/',
    },
    {
      code: 'EN 60079-1',
      label: 'Equipment protection by flameproof enclosures “d”',
      href: '/explosion-proof-test/',
    },
    {
      code: 'EN 60079-7',
      label: 'Equipment protection by increased safety “e”',
      href: '/atex-certification/',
    },
    {
      code: 'EN 60079-11',
      label: 'Equipment protection by intrinsic safety “i”',
      href: '/atex-certification/',
    },
    {
      code: 'EN 80079-36',
      label: 'Non-electrical equipment for explosive atmospheres — Basic method and requirements',
      href: '/atex-certification/',
    },
  ],

  faqTitle: 'FAQs',
  faqs: [
    {
      q: 'Can EN/IEC/IS 60079-0 be used alone for Ex certification?',
      a: 'No. EN/IEC/IS 60079-0 is the foundational general-requirements standard for every Ex product, but certification also requires the applicable type-of-protection standard in the EN 60079 / EN 80079 series.',
    },
    {
      q: 'What is the difference between ATEX and IECEx?',
      a: 'ATEX is mandatory for placing Ex equipment on the European Economic Area market. IECEx is an international certification system aligned to IEC Ex standards that supports multi-market acceptance and trade.',
    },
    {
      q: 'When is PESO approval required in India?',
      a: 'Under the Petroleum Rules, 2002, electrical apparatus used in defined petroleum hazardous areas requires approval from the Chief Controller of Explosives (PESO). ITC India supports testing that feeds into that approval path.',
    },
    {
      q: 'Which products can be tested for Ex / ATEX programmes?',
      a: 'Common examples include cable glands, motors, fans, blowers, junction boxes, empty panels, plugs and sockets, luminaires, pumps, valves, HVAC equipment and many mechanical Ex assemblies.',
    },
  ],
}
