/** Gallery sections: the titles and descriptions shown on the Gallery page (the photos themselves come from the CMS). */
export const GALLERY_SECTION_ORDER = ['research-events', 'workshops', 'outreach'] as const;

export const GALLERY_SECTION_META: Record<string, { title: string; description: string }> = {
  'research-events': {
    title: 'Research Events',
    description: 'Conferences, doctoral poster presentations, and research showcases.',
  },
  workshops: {
    title: 'Workshops',
    description: 'Hands-on training sessions and thematic academic workshops hosted or attended by Exploration Lab.',
  },
  outreach: {
    title: 'Outreach Programs & Lab Life',
    description: 'Community outreach visits, accessibility engagement, and Exploration Lab member gatherings.',
  },
};
