// Editorial team. Text exactly as supplied by Julie (30 Nov 2026).
// photo: file name in public/team/ (a .jpg and a .webp of the same name), or null for a placeholder.

export interface Person {
  name: string;
  credentials: string;
  title: string;
  specialty: string;
  /** Institutions, one per line; then city and country once, below them. */
  institutions: string[];
  location: string;
  photo: string | null;
  /** Conflicts of interest, as stated by the person. null = not yet received (never shown as "None"). */
  coi: string | null;
  /** Public profile links (optional). */
  x?: string;
  linkedin?: string;
}

export const LEADS: Person[] = [
  {
    name: 'Julie Hallet',
    credentials: 'MD MSc FRCSC FSSO',
    title: 'Associate Professor of Surgery',
    specialty: 'Surgical Oncology',
    institutions: [
      'University of Toronto',
      'Susan Leslie Clinic for Neuroendocrine Tumors - Sunnybrook Health Sciences Centre',
    ],
    location: 'Toronto, Ontario, Canada',
    photo: 'julie-hallet',
    x: 'https://x.com/HalletJulie',
    linkedin: 'https://www.linkedin.com/in/juliehallet/',
    coi: 'Speaking honoraria from Ipsen Biopharmaceuticals and Novartis Oncology, and advisory board fee from Curium. Holds the Canada Research Chair in Patient-centred and Quality Cancer Surgery.',
  },
  {
    name: 'Thor R. Halfdanarson',
    credentials: 'MD',
    title: 'Professor of Oncology',
    specialty: 'Medical Oncology',
    institutions: ['Mayo Clinic Comprehensive Cancer Centre'],
    location: 'Rochester, MN, USA',
    photo: 'thorvardur-halfdanarson',
    x: 'https://x.com/OncoThor',
    linkedin: 'https://www.linkedin.com/in/thorvardur-halfdanarson-3a5aa96a/',
    coi: null,
  },
];

const placeholder = (specialty: string): Person => ({
  name: '[Curator name]',
  credentials: '[Credentials]',
  title: '[Title]',
  specialty,
  institutions: ['[Institution]'],
  location: '[City, country]',
  photo: null,
  coi: null,
});

/** Name pencilled in before full details arrive: blank photo, specialty only in the overlay. */
const pencilled = (name: string, credentials: string, specialty: string): Person => ({
  name,
  credentials,
  title: '',
  specialty,
  institutions: [],
  location: '',
  photo: null,
  coi: null,
});

/** Confirmed curators, by section (from Julie; shortened to fit the photo overlay, like the co-leads). */
const CURATORS: Record<string, Person[]> = {
  Surgery: [
    {
      name: 'Alessandra Pulvirenti',
      credentials: 'MD PhD',
      title: 'Assistant Professor of Surgery',
      specialty: 'Surgical Oncology',
      institutions: [
        'University of Padova',
        'Padova University Hospital',
      ],
      location: 'Padova, Italy',
      photo: 'alessandra-pulvirenti',
      linkedin: 'https://www.linkedin.com/in/alessandra-pulvirenti-3973222b9/',
      coi: 'None',
    },
    pencilled('Seth J. Concors', 'MD', 'Surgery'),
  ],
  Pathology: [
    pencilled('Andrew M. Bellizzi', 'MD', 'Pathology'),
  ],
  'Medical Oncology': [
    {
      name: 'Udhayvir Singh Grewal',
      credentials: 'MD',
      title: 'Assistant Professor of Medical Oncology',
      specialty: 'GI and Neuroendocrine Oncology',
      institutions: [
        'Emory University',
        'Winship Cancer Institute',
      ],
      location: 'Atlanta, GA, USA',
      photo: 'udhayvir-grewal',
      x: 'https://x.com/UGrewalMD',
      coi: 'Consulting/advisory board: Boehringer Ingelheim, Exelixis, Curium Pharma (research-related consulting). Research funding (institutional): Incyte, Boehringer Ingelheim. Honoraria: Total Health, Neuroendocrine Cancer Awareness Network (NCAN), Neuroendocrine Cancer Foundation (NCF), Expert Perspectives in Medicine, Med Learning Group. Travel support: Neuroendocrine Cancer Awareness Network (NCAN), Neuroendocrine Cancer Foundation (NCF), North American Neuroendocrine Tumor Society (NANETS).',
    },
    {
      name: 'Tharani Krishnan',
      credentials: 'MBBS FRACP MHLM',
      title: '',
      specialty: 'Medical Oncology',
      institutions: ['Flinders Centre for Innovation in Cancer', 'Flinders University'],
      location: 'Bedford Park, SA, Australia',
      photo: 'tharani-krishnan',
      linkedin: 'https://www.linkedin.com/in/tharani-krishnan-21b90517b/',
      coi: 'Travel funding: Merck.',
    },
    pencilled('Mairéad G. McNamara', 'MB PhD', 'Medical Oncology'),
  ],
  Theranostics: [
    {
      name: 'David L. Chan',
      credentials: 'MBBS PhD FRACP',
      title: 'Associate Professor of Medicine',
      specialty: 'Medical Oncology',
      institutions: ['Royal North Shore Hospital', 'University of Sydney'],
      location: 'Sydney, Australia',
      photo: 'david-chan',
      coi: 'Honoraria from Ipsen, Novartis and Camurus; advisory boards for Merck; research funding from Novartis and Ipsen.',
    },
    pencilled('Ephraim E. Parent', 'MD PhD', 'Theranostics'),
    pencilled('Cecilia Carreras Velázquez', 'MD', 'Theranostics'),
  ],
  Endocrinology: [
    {
      name: 'Johannes Hofland',
      credentials: 'MD',
      title: 'Associate Professor',
      specialty: 'Endocrinology',
      institutions: ['Erasmus MC Cancer Institute', 'University Medical Center Rotterdam'],
      location: 'Rotterdam, The Netherlands',
      photo: 'johannes-hofland',
      linkedin: 'https://www.linkedin.com/in/hans-hofland-a51233a2',
      coi: 'Speaker fee from Recordati.',
    },
    {
      name: 'Jaydira Del Rivero',
      credentials: 'MD',
      title: 'Associate Research Physician',
      specialty: 'Medical Oncology and Endocrinology',
      institutions: ['National Cancer Institute, NIH'],
      location: 'Bethesda, MD, USA',
      photo: 'jaydira-del-rivero',
      x: 'https://x.com/JaydiDelRivero',
      linkedin: 'https://www.linkedin.com/in/jaydira-del-rivero-5aba528b',
      coi: 'None',
    },
    pencilled('Veronica Boyle', 'MBChB PhD', 'Endocrinology'),
  ],
  'Translational Sciences': [
    {
      name: 'Eleonora Pelle',
      credentials: 'MD',
      title: 'Research Scientist, Research Instructor',
      specialty: 'Medical Oncology',
      institutions: ['Moffitt Cancer Center'],
      location: 'Tampa, FL, USA',
      photo: 'eleonora-pelle',
      coi: 'None',
    },
    {
      name: 'Iacovos P. Michael',
      credentials: 'PhD',
      title: 'Scientist and Assistant Professor',
      specialty: 'Translational Sciences',
      institutions: ['Sunnybrook Research Institute', 'University of Toronto'],
      location: 'Toronto, ON, Canada',
      photo: 'iacovos-michael',
      x: 'https://x.com/IacovosMichael',
      linkedin: 'https://www.linkedin.com/in/iacovos-michael-9ab09427/',
      coi: 'None',
    },
  ],
};

/** Empty placeholder seats per section. Julie removed them all (14 Dec 2026); raise a number to show "[Curator name]" seats again. */
const SEATS: Record<string, number> = {};

/** Each section shows its confirmed curators, then placeholders up to its seat count. */
export const EDITOR_SECTIONS: { section: string; people: Person[] }[] = [
  'Surgery', 'Medical Oncology', 'Pathology', 'Theranostics', 'Endocrinology', 'Translational Sciences',
].map((section) => {
  const people = CURATORS[section] ?? [];
  return { section, people: [...people, ...Array.from({ length: Math.max(0, (SEATS[section] ?? 0) - people.length) }, () => placeholder(section))] };
});
