export const statement = [
  "Design strategist with an engineer's background. I turn complex, multi-stakeholder problems into practical innovation: defining the opportunity and moving it into action within real-world constraints.",
];

export const current = "Design research and AI strategy for Next-Gen NAEP, the Nation's Report Card.";

export const workedWith = [
  'U.S. Department of Education (NAGB, NCES)',
  'Education First',
  "Lurie Children's Hospital",
  'National Instruments',
  'Chicago Park District [CHECK: include?]',
];

export const education = [
  { school: 'Illinois Institute of Technology', degree: 'Master of Design and Master of Public Administration', year: '2026' },
  { school: 'University of Minnesota', degree: 'BS, Mechanical Engineering' },
];

export interface Publication {
  title: string;
  venue: string;
  status: string;
}

export const publications: { project: string; note: string; items: Publication[] } = {
  project: "Pediatric hospital-at-home study, with Lurie Children's Hospital",
  note: 'Co-author',
  items: [
    { title: '[CHECK: title]', venue: '[CHECK: journal]', status: 'Submitted [CHECK: status]' },
    { title: '[CHECK: title]', venue: '[CHECK: journal]', status: 'In preparation [CHECK: status]' },
  ],
};

export const links = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/brian-dexheimer-28b810ab/' },
  { label: 'GitHub', href: 'https://github.com/bdexheim' },
];
