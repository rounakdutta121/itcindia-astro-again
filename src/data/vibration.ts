import { company } from './content'

export const vibrationHeroImage = {
  landscape: '/images/vibration/hero-slide-1.webp',
  portrait: '/images/vibration/hero-slide-1-portrait.webp',
}

export const vibrationLabImages = [
  '/images/vibration/lab-1.webp',
  '/images/vibration/lab-2.webp',
  '/images/vibration/lab-3.webp',
  '/images/vibration/lab-4.webp',
  '/images/vibration/lab-5.webp',
  '/images/vibration/lab-6.webp',
  '/images/vibration/lab-7.webp',
  '/images/vibration/lab-8.webp',
  '/images/vibration/lab-9.webp',
  '/images/vibration/lab-10.webp',
]

/** Main page copy — exact wording from the Vibration Testing overview document. */
export const vibrationPage = {
  intro: [
    'Vibration Testing is used to examine any device’s mechanical potential to withstand real-world operational and environmental conditions. The test creates a simulated set-up, producing the effects of load imparted during the use case, testing the device under varied parameters and finally generating the conclusive test report. The report then further helps in understanding and analysing the physical strength of the device under test (DUT), highlighting any possible risk or scope of improvement. This test is significant because it comes under several recognised standards serving distinct purposes for primarily electric and electronic devices.',
    'At ITC India, we promise to conduct the vibration testing by understanding the client’s requirements, the equipment’s compatibility and the need for respective tests in order to meet the expectations. With testing experience since 2009, prescribed standards and latest testing equipment, we cover all parameters fulfilling the requirements.',
  ],
  cta: 'Get Vibration Testing Done!',
  whyTitle: 'Why Do We Need Vibration Testing?',
  why: [
    'The aim to perform vibration testing on any equipment is to highlight any kind of structural fault, load strength, functional response along with other vibrational parameters like resonance frequency, amplitude tolerance and more. When a device is brought for service, it goes under various dynamic shock and load conditions which trigger the physical potential. Thus, to expose the device against these conditions before the service usage, vibration testing is used.',
    'With the help of standard testing methods, various prescribed vibration testing machines and methods are used to replicate the effects of the load and vibrations on the specimen, noting its response in terms of functional, structural and state transitions to prepare the final output report.',
  ],
  typesTitle: 'Types of Vibration Testing',
  typesIntro:
    'The modes of vibration testing change with the respective standard referred. However, there can be two categories to segregate vibration testing.',
  typesList: ['Sinusoidal Vibrations Testing', 'Random Vibrations'],
  sinusoidal:
    'Sinusoidal Vibration Testing (also known as sine testing) is a method where the equipment is tested against specified sinusoidal vibrations using the vibration shaker machine such that the mounting points of the fixture move in phase along parallel axes with uniform amplitude, maintaining spatial and temporal coherence. To determine the tolerance amplitude, different standards recommend different changes in the specified value. The device under test (DUT) undergoes one single testing frequency at a time.',
  random:
    'Random Vibration Testing is a method to test any equipment’s adequacy to resist dynamic loads without losing its functional and structural integrity. The specimen undergoes the test with single or multiple control points each supplied with random frequencies (as guided by the standard) giving the equipment an overall dynamic frequency experience. The specimen exhibits a non-deterministic, stochastic response across the defined frequency spectrum along the motion axis.',
  afterTypes:
    'After the testing is done, the equipment shall be visually examined as well as electrically and mechanically checked as specified. The testing helps in finding out the endurance of the equipment against all possible sorts of vibrations.',
  standardsTitle: 'Popular standards of Vibration Testing:',
  standardsIntro:
    'With a variety of vibration testing standards followed, we at ITC India conduct the testing based on the listed standards:',
  popularStandards: [
    { label: 'IEC 60068 - 2 - 6', href: '/iec-60068-2-6-vibration-testing-2-2/' },
    { label: 'IEC 60068 - 2 - 64', href: '/vibration-testing/#standards' },
    { label: 'IEC 60068 - 2 - 27', href: '/vibration-testing/#standards' },
    { label: 'IEC 60068 - 2 - 80', href: '/vibration-testing/#standards' },
    { label: 'IEC 60068 - 2 - 81', href: '/vibration-testing/#standards' },
    { label: 'IEC 60068 - 2 - 31', href: '/vibration-testing/#standards' },
    { label: 'IEC 60068 - 2 - 55', href: '/vibration-testing/#standards' },
    { label: 'JSS 55555 Test No. 28', href: '/jss-55555-testing/' },
  ],
  standardsMore: 'And more…',
  distinctionsTitle: 'Distinctions:',
  distinctionsIntro:
    'Each standard differs in the equipment it covers, its test parameters and its method. Below is a short description of the vibration and shock testing standards our vibration testing lab in India works to, from sine and random vibration to shock, bounce and railway tests.',
  distinctions: [
    {
      title: 'IEC 60068-2-6:',
      href: '/iec-60068-2-6-vibration-testing-2-2/',
      text: 'This part of IEC 60068 deals with the method of test (sine testing) used to check compliance of components and equipment which during transportation or in service are subjected to harmonic vibrational patterns. These conditions are replicated empirically in a controlled environment, examining the specimen and recording its response as an analysis report. Majorly serving the purpose for industrial and commercial equipment, IEC 60068-2-6 becomes an internationally recognised standard for sine testing.',
    },
    {
      title: 'IEC 60068-2-64:',
      href: '/vibration-testing/#standards',
      text: 'This part of IEC 60068 deals with the method of test (random vibration) used to check the strength of the device under test (DUT) when subjected under vibrations of stochastic nature during transportation or in service conditions. The simulated set-up uses a single or multiple control points system to conduct the test using different frequencies on the specimen recording its response. And thus, IEC 60068-2-64 is recognised as an international standard for broadband random vibration testing.',
    },
    {
      title: 'IEC 60068-2-27 (Shock):',
      href: '/vibration-testing/#standards',
      text: 'IEC 60068-2-27 is the shock test for components and equipment that may face occasional or repeated shocks during storage, transportation or use. It reveals mechanical weakness and degradation caused by those shocks. Products are usually tested unpackaged, or in their transport case when the case is treated as part of the specimen. Annex A of the standard guides the choice of severity and pulse shape, which should match the real environment as closely as possible.',
    },
    {
      title: 'IEC 60068-2-80 (Mixed-Mode Vibration):',
      href: '/vibration-testing/#standards',
      text: 'IEC 60068-2-80 checks whether a specimen can withstand mixed-mode vibration, where sine and random vibration act together, without loss of function or structural integrity. Mixed vibration is typical of tracked vehicles and helicopters. The method is designed mainly for electrical and electromechanical specimens, though it is not limited to them.',
    },
    {
      title: 'IEC 60068-2-81 (Shock Response Spectrum Synthesis):',
      href: '/vibration-testing/#standards',
      text: 'IEC 60068-2-81 describes shock tests that use a synthesised shock response spectrum (SRS). It is intended for components, equipment and products that may be exposed to severe transient shocks, where a simple half-sine or saw-tooth pulse does not represent the real event.',
    },
    {
      title: 'IEC 60068-2-31 (Rough Handling Shocks):',
      href: '/vibration-testing/#standards',
      text: 'IEC 60068-2-31 simulates the knocks, jolts and falls that equipment may suffer during maintenance or rough handling in use. It is mainly intended for electronic equipment. It does not simulate the shocks of being carried as loosely restrained cargo; for that, IEC 60068-2-55 applies.',
    },
    {
      title: 'IEC 60068-2-55 (Loose Cargo and Bounce):',
      href: '/vibration-testing/#standards',
      text: 'IEC 60068-2-55 assesses a specimen’s resistance to bounce, for example when it is carried as loose freight on wheeled vehicles. Products are often tested in their packaging or transport case.',
    },
    {
      title: 'JSS 55555 (Test No. 28):',
      href: '/jss-55555-testing/',
      text: 'Joint Services Specification (JSS 55555) specifies environmental test procedures for military electronic and electrical equipment. Out of its 31 specified testings, Test Number 28 talks about vibration testing where both sine test (as Sinusoidal Vibration System) and random vibration test (Random Vibration System) are included. Describing the various parameters and scope of response, the fourth revision in JSS 55555 finds random vibration testing a more effective method of exposing the structural weakness of the equipment.',
    },
    {
      title: 'JSS 50101 (Test No. 23):',
      href: '/jss-50101-testing/',
      text: 'Joint Service Specification Number 50101 provides methods and norms for environment testing of electronic devices and components used in defense services. This test serves the intention of predetermining the potential cause of failure when exposed to the service environment. Its Test Number 23 elaborates on sinusoidal vibration testing where the specimen is subjected to vibrational parameters explicitly mentioned with characteristics. The referred table is titled as Sinusoidal Vibration Severities.',
    },
    {
      title: 'IEC 61373',
      href: '/iec-61373-vibration-testing/',
      text: 'This international standard defines shock and vibration testing requirements for railway rolling stock equipment. It specifies random vibration and shock testing levels to verify that equipment can withstand the random operational vibrations and impacts encountered during train transit.',
    },
  ],
  howTitle: 'How is Vibration Testing performed?',
  howIntro:
    'The procedure of vibration testing is varied and elaborated in different cases. But an overview, demonstrating how is a test conducted is mentioned below:',
  howSteps: [
    'The test begins with its purpose, taken from the standard being followed, which is to confirm that the equipment can withstand the vibration it will face in service.',
    'The equipment\'s details are noted, and the equipment specification sets the vibration type, frequency range, strength and duration. Its condition is then checked visually, electrically and mechanically.',
    'The equipment is fixed to the vibration table the way it is fixed in service, with control sensors placed near its fixing points.',
    'The machine is set up and its limits are checked, then the vibration is started at a low level to confirm the equipment and machine respond as expected.',
    'The full vibration is then applied for the set time in each of the three axes, while the equipment is observed and any unusual behaviour is recorded.',
    'When the run ends, the equipment is checked again and compared with its starting condition, and the results go into a report with the test conditions and the pass or fail outcome.',
  ],
  faqTitle: 'Frequently Asked Questions (FAQs):',
  faqs: [
    {
      q: 'Why does an appliance need Vibration testing?',
      a: 'Vibration testing helps in predetermination of structural and functional fault in any electronic and electrical devices when they are subjected to dynamic vibrations during transportation or in service.',
    },
    {
      q: 'Which is the best laboratory for Vibration Testing?',
      a: 'ITC India with the help of well equipped laboratories, technically experienced staff and a variety of testing standards covered serves as the best testing for vibration testing.',
    },
    {
      q: 'Can I get my equipment tested on multiple standards?',
      a: 'Yes, if the client demands to get their specimen tested for multiple standards, we do assure to provide the facility along with guidance and assistance of technical experts.',
    },
    {
      q: 'How many total standards of Vibration Testing is provided by ITC India?',
      a: 'About 12 distinct standards of vibration testing are provided as service by ITC India’s laboratories.',
    },
    {
      q: 'How would I know specifically about the testing needed by my product?',
      a: `One can get proper assistance, recommendations regarding testing and support from our expert’s side. You can book an appointment on call @${company.phoneDisplay} or visit `,
      linkSite: true as const,
    },
  ],
  whatsappHref: `https://wa.me/${company.whatsapp}`,
}
