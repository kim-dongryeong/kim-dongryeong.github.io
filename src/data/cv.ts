// CV content. Every section with an empty list is hidden on the page.
// Fill these in; nothing here is published until the site is deployed.

export interface Entry {
  title: string;      // role, degree or certificate
  org: string;        // company, school or issuer
  period: string;     // e.g. '2021 – 2024'
  location?: string;
  points?: string[];  // one line per achievement
}

export const CV = {
  summary: '',
  experience: [] as Entry[],
  education: [] as Entry[],
  skills: [] as { group: string; items: string[] }[],
  languages: [] as { name: string; level: string }[],
  pdf: '', // e.g. '/cv/kim-dongryeong-cv.pdf' once a PDF is placed in public/cv/
};
