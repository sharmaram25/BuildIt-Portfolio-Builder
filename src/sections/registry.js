// Section registry: the single source of truth for every block type.
// - fields: drives the inspector UI (schema-driven editor)
// - defaults: data a freshly-added block starts with
// - variants: alternate layouts of the same content
// Renderers live in ./blocks and only read keys declared here.

import { uid } from '../lib/utils';
import { SOCIAL_PLATFORMS, SERVICE_ICONS } from './icons';

const opts = (obj) => Object.entries(obj).map(([value, v]) => ({ value, label: v.label ?? v }));

// ---------- reusable field fragments ----------
const heading = (def = '') => [
  { key: 'eyebrow', label: 'Eyebrow', type: 'text', placeholder: 'Short label above the heading', hint: 'Optional. Small text above the heading.' },
  { key: 'title', label: 'Heading', type: 'text', placeholder: def },
  { key: 'subtitle', label: 'Intro', type: 'textarea', rows: 2, placeholder: 'Optional sentence under the heading' },
];

const cta = (prefix, label) => [
  { key: `${prefix}Label`, label: `${label} button`, type: 'text', placeholder: 'Leave empty to hide', group: label },
  { key: `${prefix}Href`, label: `${label} link`, type: 'url', placeholder: '#contact or https://…', hint: 'Use #section-id to jump to a section on this page.', group: label },
];

export const CATEGORIES = [
  { id: 'intro', label: 'Introduction' },
  { id: 'work', label: 'Work' },
  { id: 'career', label: 'Career' },
  { id: 'proof', label: 'Credibility' },
  { id: 'business', label: 'Business' },
  { id: 'media', label: 'Media' },
  { id: 'contact', label: 'Contact' },
  { id: 'layout', label: 'Layout' },
];

export const SECTIONS = {
  hero_banner: {
    label: 'Hero',
    category: 'intro',
    description: 'Big opening statement with call-to-action buttons.',
    anchor: '',
    navDefault: false,
    variants: [
      { value: 'statement', label: 'Statement' },
      { value: 'split', label: 'Split with image' },
      { value: 'cover', label: 'Full-bleed image' },
    ],
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', type: 'text', placeholder: 'e.g. Available for freelance work' },
      { key: 'title', label: 'Headline', type: 'textarea', rows: 2, placeholder: 'What you do, in one sentence' },
      { key: 'subtitle', label: 'Supporting text', type: 'textarea', rows: 3 },
      ...cta('primary', 'Primary'),
      ...cta('secondary', 'Secondary'),
      { key: 'image', label: 'Image', type: 'image', hint: 'Used by the Split and Full-bleed layouts.' },
      { key: 'imageAlt', label: 'Image description (alt text)', type: 'text', placeholder: 'Describe the image for screen readers' },
    ],
    defaults: () => ({
      eyebrow: 'Product designer in Lisbon',
      title: 'I design software for finance, health and logistics teams.',
      subtitle: 'I’ve worked on specialist tools for eight years, from early research to release.',
      primaryLabel: 'See selected work',
      primaryHref: '#work',
      secondaryLabel: 'Get in touch',
      secondaryHref: '#contact',
      image: '',
      imageAlt: '',
    }),
  },

  personal_info: {
    label: 'Profile',
    category: 'intro',
    description: 'Photo, name, role, location and quick contact details.',
    anchor: 'profile',
    navDefault: false,
    variants: [
      { value: 'split', label: 'Side by side' },
      { value: 'centered', label: 'Centered' },
      { value: 'card', label: 'Card' },
    ],
    fields: [
      { key: 'photo', label: 'Photo', type: 'image', shape: 'square' },
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'title', label: 'Role / headline', type: 'text' },
      { key: 'bio', label: 'Short bio', type: 'textarea', rows: 4 },
      { key: 'availability', label: 'Status badge', type: 'text', placeholder: 'e.g. Open to new roles', hint: 'Shown as a small badge. Leave empty to hide.' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone', type: 'tel' },
      { key: 'resumeUrl', label: 'Résumé / CV link', type: 'url', placeholder: 'Link to a PDF (Google Drive, Dropbox…)' },
    ],
    defaults: () => ({
      photo: '',
      name: 'Your Name',
      title: 'What you do',
      bio: 'Two or three sentences about the work you do, who you do it for, and what makes your approach different.',
      availability: 'Open to new projects',
      location: 'City, Country',
      email: 'you@example.com',
      phone: '',
      resumeUrl: '',
    }),
  },

  about: {
    label: 'About',
    category: 'intro',
    description: 'Your story, with an optional portrait and key facts.',
    anchor: 'about',
    navDefault: true,
    variants: [
      { value: 'split', label: 'Heading left' },
      { value: 'image', label: 'With image' },
      { value: 'centered', label: 'Centered' },
    ],
    fields: [
      ...heading('About'),
      { key: 'content', label: 'Text', type: 'textarea', rows: 8, hint: 'Leave a blank line between paragraphs.' },
      { key: 'facts', label: 'Quick facts', type: 'list', itemLabel: (i) => i.label || 'Fact', newItem: () => ({ label: 'Label', value: 'Value' }), itemFields: [
        { key: 'label', label: 'Label', type: 'text' },
        { key: 'value', label: 'Value', type: 'text' },
      ] },
      { key: 'image', label: 'Image', type: 'image', hint: 'Used by the “With image” layout.' },
      { key: 'imageAlt', label: 'Image description (alt text)', type: 'text' },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'About',
      subtitle: '',
      content:
        'I started out in print, which taught me to care about hierarchy, rhythm and restraint. Today I bring the same discipline to digital products.\n\nI work best embedded with small teams, close to engineers and the people who will use what we build.',
      facts: [
        { label: 'Based in', value: 'Lisbon, Portugal' },
        { label: 'Experience', value: '8 years' },
        { label: 'Languages', value: 'English, Portuguese' },
      ],
      image: '',
      imageAlt: '',
    }),
  },

  skills: {
    label: 'Skills',
    category: 'career',
    description: 'Tools and abilities as tags, groups or proficiency bars.',
    anchor: 'skills',
    navDefault: false,
    variants: [
      { value: 'groups', label: 'Grouped' },
      { value: 'chips', label: 'Tags' },
      { value: 'bars', label: 'Proficiency bars' },
    ],
    fields: [
      ...heading('Skills'),
      { key: 'items', label: 'Skills', type: 'list', itemLabel: (i) => i.name || 'Skill', newItem: () => ({ name: 'New skill', group: '', level: 70 }), itemFields: [
        { key: 'name', label: 'Skill', type: 'text' },
        { key: 'group', label: 'Group', type: 'text', placeholder: 'e.g. Languages, Tools', hint: 'Used by the Grouped layout.' },
        { key: 'level', label: 'Proficiency', type: 'range', min: 0, max: 100, step: 5, hint: 'Only shown in the Proficiency bars layout.' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Skills & tools',
      subtitle: '',
      items: [
        { name: 'Product strategy', group: 'Practice', level: 85 },
        { name: 'Interaction design', group: 'Practice', level: 95 },
        { name: 'User research', group: 'Practice', level: 80 },
        { name: 'Figma', group: 'Tools', level: 95 },
        { name: 'Prototyping', group: 'Tools', level: 85 },
        { name: 'HTML & CSS', group: 'Tools', level: 70 },
      ],
    }),
  },

  projects: {
    label: 'Projects',
    category: 'work',
    description: 'Case studies with images, tags and links.',
    anchor: 'work',
    navDefault: true,
    variants: [
      { value: 'grid', label: 'Grid' },
      { value: 'feature', label: 'Large rows' },
      { value: 'list', label: 'Compact list' },
    ],
    fields: [
      ...heading('Selected work'),
      { key: 'items', label: 'Projects', type: 'list', itemLabel: (i) => i.title || 'Project', newItem: () => ({ id: uid(), title: 'New project', description: '', year: '', role: '', image: '', imageAlt: '', tags: [], liveUrl: '', repoUrl: '' }), itemFields: [
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea', rows: 3, hint: 'Lead with the outcome: what changed because of this work?' },
        { key: 'role', label: 'Your role', type: 'text', placeholder: 'e.g. Lead designer' },
        { key: 'year', label: 'Year', type: 'text' },
        { key: 'image', label: 'Cover image', type: 'image' },
        { key: 'imageAlt', label: 'Image description', type: 'text' },
        { key: 'tags', label: 'Tags', type: 'tags', placeholder: 'Type and press Enter' },
        { key: 'liveUrl', label: 'Project link', type: 'url' },
        { key: 'repoUrl', label: 'Source code link', type: 'url' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Selected work',
      subtitle: '',
      items: [
        { id: uid(), title: 'Ledger, reconciliation for finance teams', description: 'Redesigned month-end close for a 40-person finance org. Cut reconciliation time from four days to one.', year: '2026', role: 'Lead designer', image: '', imageAlt: '', tags: ['Fintech', 'Web app'], liveUrl: '', repoUrl: '' },
        { id: uid(), title: 'Ward, nurse handover on iPad', description: 'A shift-handover tool used across 12 hospital wards, designed with nurses on night shifts.', year: '2025', role: 'Product designer', image: '', imageAlt: '', tags: ['Health', 'iPad'], liveUrl: '', repoUrl: '' },
      ],
    }),
  },

  experience: {
    label: 'Experience',
    category: 'career',
    description: 'Work history with roles, dates and highlights.',
    anchor: 'experience',
    navDefault: true,
    variants: [
      { value: 'timeline', label: 'Timeline' },
      { value: 'table', label: 'Two-column' },
    ],
    fields: [
      ...heading('Experience'),
      { key: 'items', label: 'Positions', type: 'list', itemLabel: (i) => [i.role, i.company].filter(Boolean).join(' · ') || 'Position', newItem: () => ({ id: uid(), role: 'Role', company: 'Company', location: '', start: '', end: 'Present', description: '' }), itemFields: [
        { key: 'role', label: 'Role', type: 'text' },
        { key: 'company', label: 'Company', type: 'text' },
        { key: 'location', label: 'Location', type: 'text' },
        { key: 'start', label: 'Start', type: 'text', placeholder: 'e.g. Mar 2022' },
        { key: 'end', label: 'End', type: 'text', placeholder: 'e.g. Present' },
        { key: 'description', label: 'What you did', type: 'textarea', rows: 4, hint: 'Start lines with “- ” to make a bullet list.' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Experience',
      subtitle: '',
      items: [
        { id: uid(), role: 'Senior Product Designer', company: 'Northwind', location: 'Remote', start: '2023', end: 'Present', description: '- Lead design for the payments platform (3 squads)\n- Built and maintain the design system used by 40+ engineers' },
        { id: uid(), role: 'Product Designer', company: 'Fabrikam Health', location: 'Lisbon', start: '2019', end: '2023', description: 'Designed clinical tools used daily by 2,000+ nurses across Portugal and Spain.' },
      ],
    }),
  },

  education: {
    label: 'Education',
    category: 'career',
    description: 'Degrees, courses and certifications.',
    anchor: 'education',
    navDefault: false,
    variants: [{ value: 'list', label: 'List' }, { value: 'cards', label: 'Cards' }],
    fields: [
      ...heading('Education'),
      { key: 'items', label: 'Entries', type: 'list', itemLabel: (i) => i.degree || 'Entry', newItem: () => ({ id: uid(), degree: 'Degree', school: 'School', start: '', end: '', details: '' }), itemFields: [
        { key: 'degree', label: 'Degree / course', type: 'text' },
        { key: 'school', label: 'School', type: 'text' },
        { key: 'start', label: 'Start', type: 'text' },
        { key: 'end', label: 'End', type: 'text' },
        { key: 'details', label: 'Details', type: 'textarea', rows: 2, placeholder: 'Honours, thesis, GPA…' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Education',
      subtitle: '',
      items: [{ id: uid(), degree: 'BA Communication Design', school: 'University of Lisbon', start: '2013', end: '2017', details: 'Graduated with distinction.' }],
    }),
  },

  timeline: {
    label: 'Timeline',
    category: 'career',
    description: 'Milestones in chronological order.',
    anchor: 'journey',
    navDefault: false,
    variants: [{ value: 'vertical', label: 'Vertical' }, { value: 'horizontal', label: 'Horizontal' }],
    fields: [
      ...heading('Milestones'),
      { key: 'items', label: 'Milestones', type: 'list', itemLabel: (i) => [i.date, i.title].filter(Boolean).join(', ') || 'Milestone', newItem: () => ({ id: uid(), date: '', title: 'Milestone', description: '' }), itemFields: [
        { key: 'date', label: 'Date', type: 'text' },
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea', rows: 2 },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Milestones',
      subtitle: '',
      items: [
        { id: uid(), date: '2017', title: 'Graduated', description: 'Communication design, University of Lisbon.' },
        { id: uid(), date: '2019', title: 'First product role', description: 'Joined Fabrikam Health as its second designer.' },
        { id: uid(), date: '2023', title: 'Went senior', description: 'Took on design leadership for payments.' },
      ],
    }),
  },

  services: {
    label: 'Services',
    category: 'business',
    description: 'What you offer, with optional prices.',
    anchor: 'services',
    navDefault: true,
    variants: [{ value: 'numbered', label: 'Numbered' }, { value: 'cards', label: 'Cards with icons' }, { value: 'list', label: 'List' }],
    fields: [
      ...heading('Services'),
      { key: 'items', label: 'Services', type: 'list', itemLabel: (i) => i.title || 'Service', newItem: () => ({ id: uid(), title: 'Service', description: '', price: '', icon: 'none' }), itemFields: [
        { key: 'title', label: 'Name', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea', rows: 3 },
        { key: 'price', label: 'Price', type: 'text', placeholder: 'e.g. From €2,000' },
        { key: 'icon', label: 'Icon', type: 'select', options: opts(SERVICE_ICONS), hint: 'Shown by the Cards layout.' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'How I can help',
      subtitle: '',
      items: [
        { id: uid(), title: 'Product design', description: 'End-to-end design of new products and features, from discovery to developer handoff.', price: '', icon: 'pen' },
        { id: uid(), title: 'Design systems', description: 'Audit, build or rescue a component library your team will actually use.', price: '', icon: 'layers' },
        { id: uid(), title: 'Research sprints', description: 'Two-week studies that answer one important question with real users.', price: '', icon: 'search' },
      ],
    }),
  },

  pricing: {
    label: 'Pricing',
    category: 'business',
    description: 'Packages or plans with features.',
    anchor: 'pricing',
    navDefault: false,
    variants: [{ value: 'cards', label: 'Cards' }],
    fields: [
      ...heading('Pricing'),
      { key: 'items', label: 'Plans', type: 'list', itemLabel: (i) => i.name || 'Plan', newItem: () => ({ id: uid(), name: 'Plan', price: '', period: '', description: '', features: [], highlighted: false, ctaLabel: 'Get started', ctaHref: '#contact' }), itemFields: [
        { key: 'name', label: 'Name', type: 'text' },
        { key: 'price', label: 'Price', type: 'text' },
        { key: 'period', label: 'Period', type: 'text', placeholder: 'e.g. per project' },
        { key: 'description', label: 'Description', type: 'textarea', rows: 2 },
        { key: 'features', label: 'Included', type: 'lines', placeholder: 'One item per line' },
        { key: 'highlighted', label: 'Highlight this plan', type: 'toggle' },
        { key: 'ctaLabel', label: 'Button text', type: 'text' },
        { key: 'ctaHref', label: 'Button link', type: 'url' },
      ] },
      { key: 'note', label: 'Footnote', type: 'text', placeholder: 'e.g. Prices exclude VAT' },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Ways to work together',
      subtitle: '',
      items: [
        { id: uid(), name: 'Sprint', price: '€4,800', period: 'two weeks', description: 'A focused burst on one problem.', features: ['Kick-off workshop', 'Prototype tested with 5 users', 'Findings report'], highlighted: false, ctaLabel: 'Book a sprint', ctaHref: '#contact' },
        { id: uid(), name: 'Embedded', price: '€9,500', period: 'per month', description: 'Part of your team, three days a week.', features: ['Joins your rituals', 'Design + research', 'Design-system upkeep', 'Cancel monthly'], highlighted: true, ctaLabel: 'Start a conversation', ctaHref: '#contact' },
      ],
      note: '',
    }),
  },

  testimonials: {
    label: 'Testimonials',
    category: 'proof',
    description: 'Quotes from clients and colleagues.',
    anchor: 'testimonials',
    navDefault: false,
    variants: [{ value: 'grid', label: 'Grid' }, { value: 'spotlight', label: 'Large quote' }],
    fields: [
      ...heading('Kind words'),
      { key: 'items', label: 'Quotes', type: 'list', itemLabel: (i) => i.name || 'Quote', newItem: () => ({ id: uid(), quote: '', name: 'Name', role: '', avatar: '' }), itemFields: [
        { key: 'quote', label: 'Quote', type: 'textarea', rows: 4 },
        { key: 'name', label: 'Name', type: 'text' },
        { key: 'role', label: 'Role & company', type: 'text' },
        { key: 'avatar', label: 'Photo', type: 'image', shape: 'square' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Kind words',
      subtitle: '',
      items: [
        { id: uid(), quote: 'Rare combination of taste and rigour. Our support tickets dropped by a third within a month of launch.', name: 'Priya Natarajan', role: 'VP Product, Northwind', avatar: '' },
        { id: uid(), quote: 'She spent two weeks on the wards before designing anything. The nurses noticed.', name: 'Tomás Ferreira', role: 'Head of Nursing IT, Fabrikam', avatar: '' },
      ],
    }),
  },

  stats: {
    label: 'Numbers',
    category: 'proof',
    description: 'Key figures that back up your work.',
    anchor: 'numbers',
    navDefault: false,
    variants: [{ value: 'row', label: 'Row' }, { value: 'cards', label: 'Cards' }],
    fields: [
      ...heading(''),
      { key: 'items', label: 'Figures', type: 'list', itemLabel: (i) => [i.value, i.label].filter(Boolean).join(' ') || 'Figure', newItem: () => ({ value: '0', label: 'Label' }), itemFields: [
        { key: 'value', label: 'Value', type: 'text', placeholder: 'e.g. 40%' },
        { key: 'label', label: 'Label', type: 'text' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: '',
      subtitle: '',
      items: [
        { value: '8', label: 'years designing products' },
        { value: '30+', label: 'features shipped' },
        { value: '2,000', label: 'daily clinical users' },
      ],
    }),
  },

  achievements: {
    label: 'Awards & Certificates',
    category: 'proof',
    description: 'Recognition, certifications and press.',
    anchor: 'awards',
    navDefault: false,
    variants: [{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }],
    fields: [
      ...heading('Recognition'),
      { key: 'items', label: 'Entries', type: 'list', itemLabel: (i) => i.title || 'Entry', newItem: () => ({ id: uid(), title: 'Award', issuer: '', date: '', description: '', url: '' }), itemFields: [
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'issuer', label: 'Issued by', type: 'text' },
        { key: 'date', label: 'Date', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea', rows: 2 },
        { key: 'url', label: 'Link / credential', type: 'url' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Recognition',
      subtitle: '',
      items: [{ id: uid(), title: 'Shortlist, Product Design', issuer: 'European Design Awards', date: '2025', description: '', url: '' }],
    }),
  },

  logos: {
    label: 'Clients & Logos',
    category: 'proof',
    description: 'Companies you have worked with or been featured by.',
    anchor: 'clients',
    navDefault: false,
    variants: [{ value: 'row', label: 'Row' }, { value: 'grid', label: 'Grid' }],
    fields: [
      { key: 'title', label: 'Label', type: 'text', placeholder: 'e.g. Trusted by' },
      { key: 'items', label: 'Logos', type: 'list', itemLabel: (i) => i.name || 'Logo', newItem: () => ({ id: uid(), name: 'Company', image: '', url: '' }), itemFields: [
        { key: 'name', label: 'Company name', type: 'text', hint: 'Shown as a wordmark when no logo is uploaded.' },
        { key: 'image', label: 'Logo', type: 'image', hint: 'Transparent PNG or SVG works best.' },
        { key: 'url', label: 'Link', type: 'url' },
      ] },
    ],
    defaults: () => ({
      title: 'Selected clients',
      items: ['Northwind', 'Fabrikam', 'Contoso', 'Tailspin', 'Litware'].map((name) => ({ id: uid(), name, image: '', url: '' })),
    }),
  },

  blog_posts: {
    label: 'Writing',
    category: 'media',
    description: 'Articles, talks, publications or press.',
    anchor: 'writing',
    navDefault: true,
    variants: [{ value: 'list', label: 'List' }, { value: 'cards', label: 'Cards' }],
    fields: [
      ...heading('Writing'),
      { key: 'items', label: 'Entries', type: 'list', itemLabel: (i) => i.title || 'Entry', newItem: () => ({ id: uid(), title: 'Title', excerpt: '', date: '', tag: '', url: '', image: '' }), itemFields: [
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'excerpt', label: 'Summary', type: 'textarea', rows: 2 },
        { key: 'date', label: 'Date', type: 'text' },
        { key: 'tag', label: 'Type / publication', type: 'text', placeholder: 'e.g. Essay, Talk, Paper' },
        { key: 'url', label: 'Link', type: 'url' },
        { key: 'image', label: 'Image', type: 'image', hint: 'Shown by the Cards layout.' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Writing & talks',
      subtitle: '',
      items: [
        { id: uid(), title: 'Designing for the night shift', excerpt: 'What three months shadowing nurses taught me about attention.', date: 'Mar 2026', tag: 'Essay', url: '', image: '' },
        { id: uid(), title: 'Your design system is a product', excerpt: 'Talk at Config Lisbon on running a system like a team, not a library.', date: 'Oct 2025', tag: 'Talk', url: '', image: '' },
      ],
    }),
  },

  gallery: {
    label: 'Gallery',
    category: 'media',
    description: 'A grid of images with captions.',
    anchor: 'gallery',
    navDefault: false,
    variants: [{ value: 'grid', label: 'Even grid' }, { value: 'masonry', label: 'Masonry' }],
    fields: [
      ...heading('Gallery'),
      { key: 'columns', label: 'Columns', type: 'select', options: [{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      { key: 'items', label: 'Images', type: 'list', itemLabel: (i, idx) => i.caption || `Image ${idx + 1}`, newItem: () => ({ id: uid(), image: '', alt: '', caption: '' }), itemFields: [
        { key: 'image', label: 'Image', type: 'image' },
        { key: 'alt', label: 'Description (alt text)', type: 'text' },
        { key: 'caption', label: 'Caption', type: 'text' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Gallery',
      subtitle: '',
      columns: '3',
      items: [1, 2, 3].map(() => ({ id: uid(), image: '', alt: '', caption: '' })),
    }),
  },

  video_showcase: {
    label: 'Video',
    category: 'media',
    description: 'Embed YouTube, Vimeo, Loom or video files.',
    anchor: 'video',
    navDefault: false,
    variants: [{ value: 'stack', label: 'Stacked' }, { value: 'grid', label: 'Grid' }],
    fields: [
      ...heading('Video'),
      { key: 'items', label: 'Videos', type: 'list', itemLabel: (i) => i.title || 'Video', newItem: () => ({ id: uid(), title: '', url: '', description: '' }), itemFields: [
        { key: 'url', label: 'Video URL', type: 'url', placeholder: 'YouTube, Vimeo, Loom or .mp4 link' },
        { key: 'title', label: 'Title', type: 'text' },
        { key: 'description', label: 'Description', type: 'textarea', rows: 2 },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Showreel',
      subtitle: '',
      items: [{ id: uid(), title: '', url: '', description: '' }],
    }),
  },

  image_block: {
    label: 'Image',
    category: 'media',
    description: 'A single image with caption.',
    anchor: '',
    navDefault: false,
    variants: [{ value: 'contained', label: 'Contained' }, { value: 'wide', label: 'Wide' }, { value: 'full', label: 'Edge to edge' }],
    fields: [
      { key: 'image', label: 'Image', type: 'image' },
      { key: 'alt', label: 'Description (alt text)', type: 'text' },
      { key: 'caption', label: 'Caption', type: 'text' },
    ],
    defaults: () => ({ image: '', alt: '', caption: '' }),
  },

  text_block: {
    label: 'Text',
    category: 'layout',
    description: 'Free-form heading and paragraphs.',
    anchor: '',
    navDefault: false,
    variants: [{ value: 'default', label: 'Article' }, { value: 'large', label: 'Large statement' }],
    fields: [
      { key: 'title', label: 'Heading', type: 'text', placeholder: 'Optional' },
      { key: 'content', label: 'Text', type: 'textarea', rows: 8, hint: 'Blank line = new paragraph. **bold**, *italic* and [links](https://…) are supported.' },
    ],
    defaults: () => ({ title: '', content: 'Write anything here — a manifesto, a note on your process, or a longer story.\n\nSupports **bold**, *italic* and [links](https://example.com).' }),
  },

  faq: {
    label: 'FAQ',
    category: 'business',
    description: 'Common questions, as an accordion.',
    anchor: 'faq',
    navDefault: false,
    variants: [{ value: 'accordion', label: 'Accordion' }, { value: 'columns', label: 'Two columns' }],
    fields: [
      ...heading('Questions'),
      { key: 'items', label: 'Questions', type: 'list', itemLabel: (i) => i.question || 'Question', newItem: () => ({ id: uid(), question: 'Question?', answer: '' }), itemFields: [
        { key: 'question', label: 'Question', type: 'text' },
        { key: 'answer', label: 'Answer', type: 'textarea', rows: 3 },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Questions',
      subtitle: '',
      items: [
        { id: uid(), question: 'What does a typical project look like?', answer: 'Most start with a one-week discovery, followed by 4–8 weeks of design in close collaboration with your engineers.' },
        { id: uid(), question: 'Do you work with agencies?', answer: 'Yes, as a contractor on longer engagements.' },
      ],
    }),
  },

  cta: {
    label: 'Call to action',
    category: 'contact',
    description: 'A bold band asking visitors to take the next step.',
    anchor: '',
    navDefault: false,
    variants: [{ value: 'centered', label: 'Centered' }, { value: 'split', label: 'Split' }],
    fields: [
      { key: 'title', label: 'Heading', type: 'textarea', rows: 2 },
      { key: 'subtitle', label: 'Text', type: 'textarea', rows: 2 },
      ...cta('primary', 'Primary'),
      ...cta('secondary', 'Secondary'),
    ],
    defaults: () => ({ title: 'Have a hard problem worth solving?', subtitle: 'I take on two new clients per quarter.', primaryLabel: 'Start a project', primaryHref: '#contact', secondaryLabel: '', secondaryHref: '' }),
  },

  contact: {
    label: 'Contact',
    category: 'contact',
    description: 'Contact details and a working message form.',
    anchor: 'contact',
    navDefault: true,
    variants: [{ value: 'split', label: 'Details + form' }, { value: 'centered', label: 'Centered' }],
    fields: [
      ...heading('Contact'),
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone', type: 'tel' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'formEnabled', label: 'Show a message form', type: 'toggle', group: 'Form' },
      { key: 'formAction', label: 'Form endpoint (optional)', type: 'url', group: 'Form', placeholder: 'https://formspree.io/f/…', hint: 'Paste a Formspree, Getform or Basin endpoint to receive messages in your inbox. Without one, the form opens the visitor’s email app addressed to you.' },
      { key: 'submitLabel', label: 'Button text', type: 'text', group: 'Form' },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'Let’s talk',
      subtitle: 'Tell me a little about your project and timeline. I reply within two working days.',
      email: 'you@example.com',
      phone: '',
      location: '',
      formEnabled: true,
      formAction: '',
      submitLabel: 'Send message',
    }),
  },

  social_links: {
    label: 'Social links',
    category: 'contact',
    description: 'Profiles on other platforms.',
    anchor: 'elsewhere',
    navDefault: false,
    variants: [{ value: 'list', label: 'Labelled list' }, { value: 'icons', label: 'Icons only' }],
    fields: [
      { key: 'title', label: 'Heading', type: 'text', placeholder: 'e.g. Elsewhere' },
      { key: 'items', label: 'Links', type: 'list', itemLabel: (i) => SOCIAL_PLATFORMS[i.platform]?.label || 'Link', newItem: () => ({ id: uid(), platform: 'website', url: '', label: '' }), itemFields: [
        { key: 'url', label: 'URL', type: 'url', placeholder: 'Paste a profile link', autodetect: 'platform' },
        { key: 'platform', label: 'Platform', type: 'select', options: opts(SOCIAL_PLATFORMS) },
        { key: 'label', label: 'Custom label', type: 'text', placeholder: 'Optional, e.g. @handle' },
      ] },
    ],
    defaults: () => ({
      title: 'Elsewhere',
      items: [
        { id: uid(), platform: 'linkedin', url: '', label: '' },
        { id: uid(), platform: 'github', url: '', label: '' },
        { id: uid(), platform: 'dribbble', url: '', label: '' },
      ],
    }),
  },

  newsletter: {
    label: 'Newsletter',
    category: 'contact',
    description: 'Email sign-up connected to your newsletter tool.',
    anchor: 'newsletter',
    navDefault: false,
    variants: [{ value: 'inline', label: 'Inline' }, { value: 'card', label: 'Card' }],
    fields: [
      { key: 'title', label: 'Heading', type: 'text' },
      { key: 'subtitle', label: 'Text', type: 'textarea', rows: 2 },
      { key: 'buttonLabel', label: 'Button text', type: 'text' },
      { key: 'formAction', label: 'Sign-up form endpoint', type: 'url', placeholder: 'https://buttondown.com/api/emails/embed-subscribe/you', hint: 'From Buttondown, ConvertKit, Mailchimp or similar. Without one, the button opens an email to you with “Subscribe” as the subject.' },
      { key: 'email', label: 'Fallback email', type: 'email' },
      { key: 'note', label: 'Small print', type: 'text', placeholder: 'e.g. One email a month. Unsubscribe any time.' },
    ],
    defaults: () => ({ title: 'Notes from the studio', subtitle: 'A monthly letter on design, tools and the work behind the work.', buttonLabel: 'Subscribe', formAction: '', email: '', note: 'One email a month. No spam.' }),
  },

  map_location: {
    label: 'Map',
    category: 'contact',
    description: 'An embedded map of your city or studio.',
    anchor: 'location',
    navDefault: false,
    variants: [{ value: 'split', label: 'Map + details' }, { value: 'wide', label: 'Wide map' }],
    fields: [
      { key: 'title', label: 'Heading', type: 'text' },
      { key: 'address', label: 'Address or place', type: 'text', hint: 'Anything Google Maps can find. A city is fine if you’d rather not share an address.' },
      { key: 'note', label: 'Details', type: 'textarea', rows: 3, placeholder: 'Opening hours, directions, time zone…' },
      { key: 'zoom', label: 'Zoom', type: 'range', min: 3, max: 18, step: 1 },
    ],
    defaults: () => ({ title: 'Where I work', address: 'Lisbon, Portugal', note: 'Working hours 9:00–17:00 WET. Happy to meet in person around Lisbon.', zoom: 12 }),
  },

  team: {
    label: 'Team',
    category: 'business',
    description: 'People you work with, for studios and collectives.',
    anchor: 'team',
    navDefault: false,
    variants: [{ value: 'grid', label: 'Grid' }],
    fields: [
      ...heading('Team'),
      { key: 'items', label: 'People', type: 'list', itemLabel: (i) => i.name || 'Person', newItem: () => ({ id: uid(), name: 'Name', role: '', photo: '', bio: '', url: '' }), itemFields: [
        { key: 'photo', label: 'Photo', type: 'image', shape: 'square' },
        { key: 'name', label: 'Name', type: 'text' },
        { key: 'role', label: 'Role', type: 'text' },
        { key: 'bio', label: 'Bio', type: 'textarea', rows: 2 },
        { key: 'url', label: 'Profile link', type: 'url' },
      ] },
    ],
    defaults: () => ({
      eyebrow: '',
      title: 'The studio',
      subtitle: '',
      items: [
        { id: uid(), name: 'Ana Duarte', role: 'Design', photo: '', bio: '', url: '' },
        { id: uid(), name: 'Rui Matos', role: 'Engineering', photo: '', bio: '', url: '' },
        { id: uid(), name: 'Inês Costa', role: 'Research', photo: '', bio: '', url: '' },
      ],
    }),
  },

  divider: {
    label: 'Divider',
    category: 'layout',
    description: 'A thin rule between sections.',
    anchor: '',
    navDefault: false,
    variants: [{ value: 'line', label: 'Line' }, { value: 'short', label: 'Short line' }, { value: 'dots', label: 'Dots' }],
    fields: [],
    defaults: () => ({}),
  },

  spacer: {
    label: 'Spacer',
    category: 'layout',
    description: 'Empty vertical space.',
    anchor: '',
    navDefault: false,
    variants: [],
    fields: [{ key: 'size', label: 'Height', type: 'select', options: [{ value: 'sm', label: 'Small' }, { value: 'md', label: 'Medium' }, { value: 'lg', label: 'Large' }, { value: 'xl', label: 'Extra large' }] }],
    defaults: () => ({ size: 'md' }),
  },
};

export const TONES = [
  { value: 'default', label: 'Base' },
  { value: 'muted', label: 'Subtle' },
  { value: 'dark', label: 'Contrast' },
  { value: 'accent', label: 'Accent' },
];

export const SPACING = [
  { value: 'compact', label: 'Compact' },
  { value: 'normal', label: 'Normal' },
  { value: 'roomy', label: 'Roomy' },
];

export function getDef(type) {
  return SECTIONS[type] || null;
}

/** Give every list item a stable id (needed for keys, drag-and-drop and editing state). */
function withItemIds(def, data) {
  for (const f of def.fields) {
    if (f.type === 'list' && Array.isArray(data[f.key])) data[f.key] = data[f.key].map((it) => (it?.id ? it : { id: uid(), ...it }));
  }
  return data;
}

/** Create a new section instance of a type. */
export function createSection(type, data, style) {
  const def = SECTIONS[type];
  if (!def) throw new Error(`Unknown section type: ${type}`);
  return {
    id: uid('s_'),
    type,
    hidden: false,
    touched: false,
    data: withItemIds(def, { ...def.defaults(), ...(data || {}) }),
    style: {
      variant: def.variants[0]?.value || 'default',
      tone: 'default',
      spacing: 'normal',
      anchor: def.anchor || '',
      inNav: def.navDefault,
      ...(style || {}),
    },
  };
}

/** Fill in any keys missing from older or imported data. */
export function normalizeSection(section) {
  const def = SECTIONS[section?.type];
  if (!def) return null;
  const base = createSection(section.type);
  const data = { ...base.data, ...(section.data || {}) };
  // Lists must be arrays with stable ids
  for (const f of def.fields) {
    if (f.type === 'list') {
      data[f.key] = (Array.isArray(data[f.key]) ? data[f.key] : []).map((item) => ({ id: item?.id || uid(), ...item }));
    }
    if ((f.type === 'tags' || f.type === 'lines') && !Array.isArray(data[f.key])) {
      data[f.key] = data[f.key] ? String(data[f.key]).split(/,|\n/).map((s) => s.trim()).filter(Boolean) : [];
    }
  }
  if (def.fields.some((f) => f.type === 'list')) {
    for (const f of def.fields.filter((x) => x.type === 'list')) {
      for (const item of data[f.key]) {
        for (const sub of f.itemFields) {
          if ((sub.type === 'tags' || sub.type === 'lines') && !Array.isArray(item[sub.key])) {
            item[sub.key] = item[sub.key] ? String(item[sub.key]).split(/,|\n/).map((s) => s.trim()).filter(Boolean) : [];
          }
        }
      }
    }
  }
  return {
    ...base,
    id: section.id || base.id,
    hidden: !!section.hidden,
    touched: section.touched ?? true,
    data,
    style: { ...base.style, ...(section.style || {}) },
  };
}

/** The label shown in navigation / layers for a section instance. */
export function sectionLabel(section) {
  const def = SECTIONS[section.type];
  const t = section.type === 'personal_info' ? '' : section.data?.title; // there, “title” is the person's role
  return (typeof t === 'string' && t.trim() && t.length < 40 ? t.trim() : null) || def?.label || section.type;
}
