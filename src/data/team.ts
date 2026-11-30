// Editorial team. Text exactly as supplied by Julie (30 Nov 2026).
// photo: file name in public/team/ (a .jpg and a .webp of the same name), or null for a placeholder.

export interface Person {
  name: string;
  credentials: string;
  title: string;
  specialty: string;
  centres: string[];
  photo: string | null;
  /** Conflicts of interest, as stated by the person. null = not yet received (never shown as "None"). */
  coi: string | null;
}

export const LEADS: Person[] = [
  {
    name: 'Julie Hallet',
    credentials: 'MD MSC FRCSC FSSO',
    title: 'Associate Professor of Surgery',
    specialty: 'Surgical Oncology',
    centres: [
      'University of Toronto, Toronto, Ontario, Canada',
      'Susan Leslie Clinic for Neuroendocrine Tumors - Sunnybrook Health Sciences Centre, Toronto, Ontario, Canada',
    ],
    photo: 'julie-hallet',
    coi: 'Speaking honoraria from Ipsen Biopharmaceuticals and Novartis Oncology, and advisory board fee from Curium. Holds the Canada Research Chair in Patient-centred and Quality Cancer Surgery.',
  },
  {
    name: 'Thorvadur Halfdanarson',
    credentials: 'MD',
    title: 'Professor of Oncology',
    specialty: 'Medical Oncology',
    centres: ['Mayo Clinic Comprehensive Cancer Centre, Rochester, MN, USA'],
    photo: 'thorvardur-halfdanarson',
    coi: null,
  },
];

const placeholder = (specialty: string): Person => ({
  name: '[Curator name]',
  credentials: '[Credentials]',
  title: '[Title]',
  specialty,
  centres: ['[Centre, city, country]'],
  photo: null,
  coi: null,
});

export const EDITOR_SECTIONS: { section: string; people: Person[] }[] = [
  'Surgery', 'Medical Oncology', 'Pathology', 'Nuclear Medicine', 'Endocrinology', 'Translational Sciences',
].map((section) => ({ section, people: [placeholder(section), placeholder(section), placeholder(section)] }));
