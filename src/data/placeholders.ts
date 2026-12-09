/**
 * Placeholder content: two entries for everything the site keeps in Firebase (Firestore) and Cloudinary.
 *
 * The real content lives in the CMS (/cms). These entries are only the empty frame: pages draw them
 * first and replace them as soon as the CMS answers, and they stay visible only if it cannot be reached.
 * The two images are stored on Cloudinary like every other photo (see the content kit).
 */

const IMAGE_BASE = 'https://res.cloudinary.com/qjhupfhl/image/upload/f_auto,q_auto/exploration-lab/site/placeholder/';

export const PLACEHOLDER_IMAGE_1 = `${IMAGE_BASE}placeholder-1`;
export const PLACEHOLDER_IMAGE_2 = `${IMAGE_BASE}placeholder-2`;

const PLACEHOLDER_TEXT = 'Placeholder text. The real content is loaded from the CMS.';

export interface PlaceholderArea {
  id: string;
  slug: string;
  title: string;
  description: string;
  body: string;
  image: string;
  order: number;
}

export interface PlaceholderPublication {
  id: string;
  title: string;
  authors: string;
  conference: string;
  year: number;
  areaTitle: string;
  areaSlug: string;
  paperUrl: string;
  order: number;
}

export interface PlaceholderPerson {
  id: string;
  name: string;
  role: 'pi' | 'phd' | 'ms' | 'mtech' | 'ug' | 'ra' | 'graduate' | 'alumni';
  desc: string;
  link: string;
  photo: string;
  order: number;
}

export interface PlaceholderNews {
  id: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  photo: string;
  order: number;
}

export interface PlaceholderCollaborator {
  id: string;
  name: string;
  kind: 'industry' | 'academia';
  logo: string;
  link: string;
  description: string;
  order: number;
}

export interface PlaceholderFundedProject {
  id: string;
  title: string;
  kind: 'project' | 'funding';
  sponsor: string;
  period: string;
  amount: string;
  description: string;
  logo: string;
  link: string;
  order: number;
}

export interface PlaceholderCourse {
  id: string;
  code: string;
  title: string;
  credits: string;
  semester: string;
  instructor: string;
  level: string;
  prerequisites: string;
  description: string;
  topics: string;
  evaluation: string;
  order: number;
}

export interface PlaceholderOpening {
  id: string;
  title: string;
  track: string;
  status: string;
  description: string;
  applyLink: string;
  order: number;
}

export interface PlaceholderGalleryItem {
  id: string;
  caption: string;
  alt: string;
  section: 'research-events' | 'workshops' | 'outreach';
  path: string;
  order: number;
}

export interface PlaceholderSlide {
  id: string;
  caption: string;
  alt: string;
  path: string;
  order: number;
}

export const placeholderAreas: PlaceholderArea[] = [
  {
    id: 'placeholder-area-1',
    slug: 'placeholder-area-1',
    title: 'Placeholder Research Area 1',
    description: PLACEHOLDER_TEXT,
    body: 'This is a placeholder research area. Add the real research areas in the CMS.',
    image: PLACEHOLDER_IMAGE_1,
    order: 1,
  },
  {
    id: 'placeholder-area-2',
    slug: 'placeholder-area-2',
    title: 'Placeholder Research Area 2',
    description: PLACEHOLDER_TEXT,
    body: 'This is a placeholder research area. Add the real research areas in the CMS.',
    image: PLACEHOLDER_IMAGE_2,
    order: 2,
  },
];

export const placeholderPublications: PlaceholderPublication[] = [
  {
    id: 'placeholder-publication-1',
    title: 'Placeholder Publication 1',
    authors: 'Placeholder Author, Placeholder Author',
    conference: 'Placeholder Venue 2025',
    year: 2025,
    areaTitle: placeholderAreas[0].title,
    areaSlug: placeholderAreas[0].slug,
    paperUrl: '',
    order: 1,
  },
  {
    id: 'placeholder-publication-2',
    title: 'Placeholder Publication 2',
    authors: 'Placeholder Author, Placeholder Author',
    conference: 'Placeholder Venue 2024',
    year: 2024,
    areaTitle: placeholderAreas[1].title,
    areaSlug: placeholderAreas[1].slug,
    paperUrl: '',
    order: 2,
  },
];

export const placeholderPeople: PlaceholderPerson[] = [
  {
    id: 'placeholder-person-1',
    name: 'Placeholder Name',
    role: 'pi',
    desc: 'Placeholder role and affiliation',
    link: '',
    photo: '',
    order: 1,
  },
  {
    id: 'placeholder-person-2',
    name: 'Placeholder Name',
    role: 'phd',
    desc: 'Placeholder role and affiliation',
    link: '',
    photo: '',
    order: 2,
  },
];

export const placeholderNews: PlaceholderNews[] = [
  {
    id: 'placeholder-news-1',
    title: 'Placeholder News 1',
    date: 'Placeholder date',
    category: 'Events',
    summary: PLACEHOLDER_TEXT,
    photo: PLACEHOLDER_IMAGE_1,
    order: 1,
  },
  {
    id: 'placeholder-news-2',
    title: 'Placeholder News 2',
    date: 'Placeholder date',
    category: 'Events',
    summary: PLACEHOLDER_TEXT,
    photo: PLACEHOLDER_IMAGE_2,
    order: 2,
  },
];

export const placeholderCollaborators: PlaceholderCollaborator[] = [
  { id: 'placeholder-collaborator-1', name: 'Placeholder Industry Partner', kind: 'industry', logo: '', link: '', description: '', order: 1 },
  { id: 'placeholder-collaborator-2', name: 'Placeholder University', kind: 'academia', logo: '', link: '', description: '', order: 2 },
];

export const placeholderFundedProjects: PlaceholderFundedProject[] = [
  {
    id: 'placeholder-funded-project-1',
    title: 'Placeholder Industrial Project',
    kind: 'project',
    sponsor: 'Placeholder sponsor',
    period: 'Placeholder period',
    amount: '',
    description: PLACEHOLDER_TEXT,
    logo: '',
    link: '',
    order: 1,
  },
  {
    id: 'placeholder-funded-project-2',
    title: 'Placeholder Funding',
    kind: 'funding',
    sponsor: 'Placeholder funding agency',
    period: 'Placeholder period',
    amount: '',
    description: PLACEHOLDER_TEXT,
    logo: '',
    link: '',
    order: 2,
  },
];

export const placeholderCourses: PlaceholderCourse[] = [1, 2].map((n) => ({
  id: `placeholder-course-${n}`,
  code: `PLACEHOLDER-${n}`,
  title: `Placeholder Course ${n}`,
  credits: 'Placeholder credits',
  semester: 'Placeholder semester',
  instructor: 'Placeholder instructor',
  level: 'Placeholder level',
  prerequisites: 'Placeholder prerequisites',
  description: PLACEHOLDER_TEXT,
  topics: 'Placeholder topic 1\nPlaceholder topic 2',
  evaluation: 'Placeholder grading structure',
  order: n,
}));

export const placeholderOpenings: PlaceholderOpening[] = [1, 2].map((n) => ({
  id: `placeholder-opening-${n}`,
  title: `Placeholder Opening ${n}`,
  track: 'Placeholder track',
  status: 'Placeholder status',
  description: PLACEHOLDER_TEXT,
  applyLink: '',
  order: n,
}));

export const placeholderGallery: PlaceholderGalleryItem[] = [
  {
    id: 'placeholder-gallery-1',
    caption: 'Placeholder photo 1',
    alt: 'Placeholder photo 1',
    section: 'research-events',
    path: PLACEHOLDER_IMAGE_1,
    order: 1,
  },
  {
    id: 'placeholder-gallery-2',
    caption: 'Placeholder photo 2',
    alt: 'Placeholder photo 2',
    section: 'workshops',
    path: PLACEHOLDER_IMAGE_2,
    order: 2,
  },
];

export const placeholderAboutSlides: PlaceholderSlide[] = [
  {
    id: 'placeholder-slide-1',
    caption: 'Placeholder slide 1',
    alt: 'Placeholder slide 1',
    path: PLACEHOLDER_IMAGE_1,
    order: 1,
  },
  {
    id: 'placeholder-slide-2',
    caption: 'Placeholder slide 2',
    alt: 'Placeholder slide 2',
    path: PLACEHOLDER_IMAGE_2,
    order: 2,
  },
];

/** The "Research Framework" figure (kept in Firestore as siteAssets/research-framework). */
export const placeholderFramework = {
  image: PLACEHOLDER_IMAGE_1,
  alt: 'Placeholder research framework figure',
  caption: 'Overview of the research framework at Exploration Lab.',
};
