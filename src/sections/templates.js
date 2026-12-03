// Starter templates. Every person and company here is fictional.
// Each template is a full project spec: theme + settings + section list.

const u = (id, w = 1400) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const S = (type, data = {}, style = {}, extra = {}) => ({ type, data, style, ...extra });
// Sections that feed the résumé but are hidden on the website
const R = (type, data) => S(type, data, {}, { hidden: true, touched: false });

export const TEMPLATES = [
  {
    id: 'developer',
    resume: { template: 'modern', font: 'plex', website: 'https://maya.example.dev' },
    name: 'Engineer',
    category: 'Tech',
    description: 'Dark, technical and to the point. Projects with source links, writing and a clean career timeline.',
    bestFor: 'Software engineers, SREs, data engineers',
    theme: { mode: 'dark', neutral: 'cool', accent: 'teal', fonts: 'technical', radius: 'small', buttons: 'match', width: 'normal' },
    settings: { siteName: 'maya.okafor', nav: { show: true, ctaLabel: 'Say hello', ctaHref: '#contact' } },
    sections: [
      S('hero_banner', {
        eyebrow: 'Backend & infrastructure engineer',
        title: 'I build systems that stay up when traffic doesn’t behave.',
        subtitle: 'Maya Okafor — seven years on payments, queues and the unglamorous plumbing that keeps products fast. Currently at Tailspin, previously Contoso Pay.',
        primaryLabel: 'Selected work', primaryHref: '#work', secondaryLabel: 'GitHub', secondaryHref: 'https://github.com',
      }),
      S('projects', {
        eyebrow: '01 — Work', title: 'Things I’ve built', subtitle: '',
        items: [
          { title: 'Ratchet', description: 'Open-source rate limiter for Go services. Token-bucket and sliding-window strategies, Redis or in-memory backends. 2.3k stars.', role: 'Author', year: '2025', tags: ['Go', 'Redis', 'Open source'], liveUrl: '', repoUrl: 'https://github.com' },
          { title: 'Settlement pipeline rewrite', description: 'Moved Contoso Pay’s nightly batch settlement to an event-driven pipeline. Settlement lag fell from 18 hours to under 4 minutes.', role: 'Tech lead', year: '2023', tags: ['Kafka', 'Postgres', 'Kotlin'], liveUrl: '', repoUrl: '' },
          { title: 'pgdiff', description: 'CLI that diffs two Postgres schemas and emits a safe, reversible migration. Used by three teams at Tailspin.', role: 'Author', year: '2024', tags: ['Rust', 'Postgres', 'CLI'], liveUrl: '', repoUrl: 'https://github.com' },
          { title: 'Incident review bot', description: 'Slack bot that assembles timelines from PagerDuty, deploy logs and chat for blameless post-mortems.', role: 'Side project', year: '2022', tags: ['TypeScript', 'Slack API'], liveUrl: '', repoUrl: 'https://github.com' },
        ],
      }, { variant: 'list', inNav: true, anchor: 'work' }),
      S('experience', {
        eyebrow: '02 — Career', title: 'Experience', subtitle: '',
        items: [
          { role: 'Staff Engineer, Platform', company: 'Tailspin', location: 'Remote', start: '2024', end: 'Present', description: '- Own the internal job-queue platform (40M jobs/day)\n- Cut p99 enqueue latency from 120ms to 9ms\n- Mentor four engineers through promotion' },
          { role: 'Senior Engineer, Payments', company: 'Contoso Pay', location: 'London', start: '2020', end: '2024', description: '- Led the settlement pipeline rewrite (team of five)\n- On-call lead; introduced SLOs and error budgets' },
          { role: 'Software Engineer', company: 'Litware', location: 'Lagos', start: '2018', end: '2020', description: 'Built the merchant API and its first public SDKs.' },
        ],
      }, { variant: 'timeline', tone: 'muted' }),
      S('skills', {
        eyebrow: '03 — Toolbox', title: 'What I work with', subtitle: '',
        items: [
          { name: 'Go', group: 'Languages' }, { name: 'Kotlin', group: 'Languages' }, { name: 'Rust', group: 'Languages' }, { name: 'TypeScript', group: 'Languages' },
          { name: 'Postgres', group: 'Data' }, { name: 'Kafka', group: 'Data' }, { name: 'Redis', group: 'Data' }, { name: 'ClickHouse', group: 'Data' },
          { name: 'Kubernetes', group: 'Infrastructure' }, { name: 'Terraform', group: 'Infrastructure' }, { name: 'AWS', group: 'Infrastructure' }, { name: 'OpenTelemetry', group: 'Infrastructure' },
        ],
      }, { variant: 'groups' }),
      S('blog_posts', {
        eyebrow: '04 — Writing', title: 'Notes', subtitle: '',
        items: [
          { title: 'Idempotency keys are a product decision', excerpt: 'Why the hardest part of exactly-once payments isn’t the database.', date: 'Sep 2026', tag: 'Essay', url: '' },
          { title: 'Back-pressure, explained with a kitchen', excerpt: 'A talk for non-engineers on why queues fill up.', date: 'Apr 2026', tag: 'Talk', url: '' },
          { title: 'What we learned running Kafka for four years', excerpt: '', date: 'Nov 2025', tag: 'Essay', url: '' },
        ],
      }, { variant: 'list' }),
      S('contact', {
        eyebrow: '', title: 'Say hello', subtitle: 'Open to staff-level platform roles and the occasional consulting engagement.',
        email: 'maya@example.dev', phone: '', location: 'Remote · GMT', formEnabled: false, formAction: '', submitLabel: 'Send',
      }, { variant: 'centered', tone: 'muted', inNav: false }),
      S('social_links', {
        title: '',
        items: [
          { platform: 'github', url: 'https://github.com', label: '' },
          { platform: 'linkedin', url: 'https://linkedin.com', label: '' },
          { platform: 'mastodon', url: 'https://hachyderm.io', label: '' },
        ],
      }, { variant: 'icons', spacing: 'compact', tone: 'muted' }),
      R('personal_info', { name: 'Maya Okafor', title: 'Staff Engineer — backend & infrastructure', bio: 'Seven years building payments, queues and platform infrastructure that stays fast under unpredictable load.', availability: '', location: 'Remote · GMT', email: 'maya@example.dev', phone: '', photo: '', resumeUrl: '' }),
      R('education', { title: 'Education', items: [{ degree: 'BEng Computer Engineering', school: 'University of Lagos', start: '2013', end: '2017', details: 'First-class honours' }] }),
    ],
  },

  {
    id: 'designer',
    resume: { template: 'classic', font: 'sans', website: 'https://lenavogt.example' },
    name: 'Product Designer',
    category: 'Design',
    description: 'Warm, editorial and image-led. Big case studies, client logos and a clear list of services.',
    bestFor: 'Product, UX and brand designers',
    theme: { mode: 'light', neutral: 'warm', accent: 'vermilion', fonts: 'editorial', radius: 'medium', buttons: 'pill', width: 'normal' },
    settings: { siteName: 'Lena Vogt', nav: { show: true, ctaLabel: 'Get in touch', ctaHref: '#contact' } },
    sections: [
      S('hero_banner', {
        eyebrow: 'Independent product designer — Berlin',
        title: 'Interfaces for people who have real work to do.',
        subtitle: 'I help B2B teams turn dense, expert workflows into software that feels obvious. Previously design lead at Fabrikam and Northwind.',
        primaryLabel: 'See case studies', primaryHref: '#work', secondaryLabel: 'Book an intro call', secondaryHref: '#contact',
      }),
      S('logos', { title: 'Teams I’ve worked with', items: ['Northwind', 'Fabrikam', 'Contoso', 'Woodgrove', 'Alpine Ski House'].map((name) => ({ name, image: '', url: '' })) }, { variant: 'row', spacing: 'compact' }),
      S('projects', {
        eyebrow: 'Case studies', title: 'Selected work', subtitle: '',
        items: [
          { title: 'Northwind Freight — dispatch console', description: 'A real-time dispatch tool for 300 operators. Calls handled per hour rose 22% in the first quarter after launch.', role: 'Design lead', year: '2026', image: u('1551288049-bebda4e38f71'), imageAlt: 'Analytics dashboard on a laptop screen', tags: ['Logistics', 'Web app', 'Design system'], liveUrl: '', repoUrl: '' },
          { title: 'Woodgrove — onboarding that converts', description: 'Rebuilt the account-opening flow for a challenger bank. Completion went from 41% to 68%.', role: 'Product designer', year: '2025', image: u('1556742049-0cfed4f6a45d'), imageAlt: 'Person paying with a card at a counter', tags: ['Fintech', 'Mobile'], liveUrl: '', repoUrl: '' },
          { title: 'Fabrikam Studio — brand & design system', description: 'One system across web, iOS and print, adopted by 60 engineers in six months.', role: 'Design lead', year: '2024', image: u('1586717791821-3f44a563fa4c'), imageAlt: 'Design components laid out on a desk', tags: ['Brand', 'Systems'], liveUrl: '', repoUrl: '' },
        ],
      }, { variant: 'feature', inNav: true, anchor: 'work' }),
      S('services', {
        eyebrow: 'Services', title: 'How we can work together', subtitle: '',
        items: [
          { title: 'Product design', description: 'From messy requirements to a tested, shippable design — working inside your team’s tools and rituals.', price: '', icon: 'pen' },
          { title: 'Design systems', description: 'Audits, foundations and component libraries that engineers actually adopt.', price: '', icon: 'layers' },
          { title: 'Design leadership', description: 'Interim design lead for teams hiring their first designers.', price: '', icon: 'compass' },
        ],
      }, { variant: 'numbered', tone: 'muted', inNav: true }),
      S('testimonials', {
        eyebrow: '', title: '', subtitle: '',
        items: [{ quote: 'Lena has a rare ability to sit with operators for a day and come back with the one change that matters. She made our product feel calm.', name: 'Jonas Albrecht', role: 'CPO, Northwind Freight', avatar: u('1507003211169-0a1dd7228f2d', 200) }],
      }, { variant: 'spotlight' }),
      S('about', {
        eyebrow: 'About', title: 'Quiet design, loud results', subtitle: '',
        content: 'I trained as a typographer, spent five years in agencies, then went in-house to learn how software really gets built.\n\nThese days I work with two or three teams a year, usually for six months or more. I like hard problems, short feedback loops and engineers who ask “why?”.',
        facts: [{ label: 'Based in', value: 'Berlin' }, { label: 'Working since', value: '2015' }, { label: 'Availability', value: 'From March 2027' }],
        image: u('1494790108377-be9c29b29330', 900), imageAlt: 'Portrait of Lena Vogt',
      }, { variant: 'image', inNav: true }),
      S('contact', {
        eyebrow: '', title: 'Start a conversation', subtitle: 'Tell me about your product and where it hurts. I reply within two working days.',
        email: 'hello@lenavogt.example', phone: '', location: 'Berlin, Germany', formEnabled: true, formAction: '', submitLabel: 'Send message',
      }, { variant: 'split', tone: 'dark' }),
      R('experience', {
        title: 'Experience',
        items: [
          { role: 'Independent Product Designer', company: 'Self-employed', location: 'Berlin', start: '2023', end: 'Present', description: '- Lead designer for Northwind Freight’s dispatch console (calls/hour +22%)\n- Redesigned Woodgrove’s account opening (completion 41% → 68%)' },
          { role: 'Design Lead', company: 'Fabrikam Studio', location: 'Berlin', start: '2019', end: '2023', description: '- Built and ran a cross-platform design system adopted by 60 engineers\n- Grew the design team from 2 to 7' },
          { role: 'Senior Designer', company: 'Northwind Digital', location: 'Hamburg', start: '2015', end: '2019', description: 'Agency work for logistics and retail clients.' },
        ],
      }),
      R('education', { title: 'Education', items: [{ degree: 'BA Communication Design', school: 'HAW Hamburg', start: '2011', end: '2015', details: 'Typography & editorial design' }] }),
      R('skills', { title: 'Skills', items: [
        { name: 'Product strategy', group: 'Design' }, { name: 'Interaction design', group: 'Design' }, { name: 'Design systems', group: 'Design' }, { name: 'User research', group: 'Design' },
        { name: 'Figma', group: 'Tools' }, { name: 'Framer', group: 'Tools' }, { name: 'HTML & CSS', group: 'Tools' },
        { name: 'German (native)', group: 'Languages' }, { name: 'English (fluent)', group: 'Languages' },
      ] }),
    ],
  },

  {
    id: 'photographer',
    resume: { template: 'classic', font: 'garamond', blocks: { services: { include: true, title: 'Commissions' }, projects: { include: false } } },
    name: 'Photographer',
    category: 'Visual',
    description: 'Full-bleed imagery on a dark canvas. A masonry gallery that lets the work breathe.',
    bestFor: 'Photographers, filmmakers, illustrators',
    theme: { mode: 'dark', neutral: 'warm', accent: 'ink', fonts: 'elegant', radius: 'none', buttons: 'match', width: 'wide' },
    settings: { siteName: 'Kai Nakamura', nav: { show: true, ctaLabel: 'Enquire', ctaHref: '#contact' } },
    sections: [
      S('hero_banner', {
        eyebrow: 'Landscape & editorial photography',
        title: 'Places at the edge of the weather.',
        subtitle: 'Kai Nakamura is a photographer based in Reykjavík, working on assignment for travel and outdoor publications.',
        primaryLabel: 'View portfolio', primaryHref: '#gallery', secondaryLabel: '', secondaryHref: '',
        image: u('1506905925346-21bda4d32df4', 2200), imageAlt: 'Mountain peaks above a sea of clouds at sunrise',
      }, { variant: 'cover' }),
      S('gallery', {
        eyebrow: '', title: 'Recent work', subtitle: '', columns: '3',
        items: [
          { image: u('1470071459604-3b5ec3a7fe05', 1000), alt: 'Misty valley with a lake below forested hills', caption: 'Lofoten, 2026' },
          { image: u('1519681393784-d120267933ba', 1000), alt: 'Snowy mountain under a starry sky', caption: 'Dolomites, 2025' },
          { image: u('1441974231531-c6227db76b6e', 1000), alt: 'Sunlight through a dense green forest', caption: 'Hokkaidō, 2025' },
          { image: u('1501785888041-af3ef285b470', 1000), alt: 'Lake with mountains reflected at dawn', caption: 'Banff, 2024' },
          { image: u('1469474968028-56623f02e42e', 1000), alt: 'Sun setting behind a mountain ridge', caption: 'Patagonia, 2024' },
          { image: u('1447752875215-b2761acb3c5d', 1000), alt: 'Forest path in soft morning light', caption: 'Black Forest, 2023' },
        ],
      }, { variant: 'masonry', inNav: true, anchor: 'gallery' }),
      S('about', {
        eyebrow: '', title: 'About', subtitle: '',
        content: 'I’ve spent twelve years chasing light through high latitudes — usually cold, often wet, always worth it.\n\nMy work has appeared in Northbound, Field & Fjord and the Alpine Ski House annual. I take on a small number of commissions each season.',
        facts: [{ label: 'Based in', value: 'Reykjavík' }, { label: 'Clients', value: 'Editorial, tourism, outdoor brands' }, { label: 'Kit', value: 'Medium format & 35mm' }],
        image: '', imageAlt: '',
      }, { variant: 'split', inNav: true }),
      S('services', {
        eyebrow: '', title: 'Commissions', subtitle: '',
        items: [
          { title: 'Editorial assignments', description: 'Travel and feature stories, including logistics in remote locations.', price: 'Day rate on request', icon: 'camera' },
          { title: 'Brand & campaign', description: 'Outdoor and lifestyle campaigns with a documentary feel.', price: 'From €3,500', icon: 'film' },
          { title: 'Fine-art prints', description: 'Archival pigment prints, signed and numbered, up to 150 cm.', price: 'From €420', icon: 'brush' },
        ],
      }, { variant: 'list', tone: 'muted', inNav: true }),
      S('contact', {
        eyebrow: '', title: 'Enquiries', subtitle: 'For commissions, licensing and print sales.',
        email: 'studio@kainakamura.example', phone: '', location: 'Reykjavík, Iceland', formEnabled: false, formAction: '', submitLabel: 'Send',
      }, { variant: 'centered' }),
      R('experience', {
        title: 'Experience',
        items: [
          { role: 'Freelance Photographer', company: 'Kai Nakamura Studio', location: 'Reykjavík', start: '2016', end: 'Present', description: '- Assignments for Northbound, Field & Fjord and Alpine Ski House\n- Fine-art print sales in 14 countries' },
          { role: 'Staff Photographer', company: 'Contoso Travel Magazine', location: 'Tokyo', start: '2012', end: '2016', description: 'Features and covers for a monthly travel title.' },
        ],
      }),
      R('skills', { title: 'Skills', items: [
        { name: 'Landscape', group: 'Photography' }, { name: 'Editorial', group: 'Photography' }, { name: 'Aerial (licensed drone pilot)', group: 'Photography' },
        { name: 'Capture One', group: 'Tools' }, { name: 'Lightroom', group: 'Tools' }, { name: 'Medium format', group: 'Tools' },
      ] }),
    ],
  },

  {
    id: 'writer',
    resume: { template: 'classic', font: 'serif', showPhoto: false, blocks: { publications: { include: true, title: 'Selected writing' } } },
    name: 'Writer',
    category: 'Writing',
    description: 'A literary layout built around words. Bylines, publications and a newsletter sign-up.',
    bestFor: 'Journalists, authors, copywriters',
    theme: { mode: 'light', neutral: 'warm', accent: 'crimson', fonts: 'literary', radius: 'small', buttons: 'match', width: 'narrow' },
    settings: { siteName: 'Clara Mendes', nav: { show: true, ctaLabel: '', ctaHref: '' } },
    sections: [
      S('personal_info', {
        photo: u('1438761681033-6461ffad8d80', 600), name: 'Clara Mendes', title: 'Journalist & author of “The Salt Roads”',
        bio: 'I write long-form features about food, migration and the economies that connect them. Contributing writer at The Harbour Review.',
        availability: 'Taking commissions for 2027', location: 'Porto, Portugal', email: '', phone: '', resumeUrl: '',
      }, { variant: 'centered' }),
      S('blog_posts', {
        eyebrow: '', title: 'Selected writing', subtitle: '',
        items: [
          { title: 'The last cod boats of Aveiro', excerpt: 'A fleet, a family and the quota that changed everything.', date: 'Oct 2026', tag: 'The Harbour Review', url: '' },
          { title: 'Who owns a recipe?', excerpt: 'Inside the legal fight over a 200-year-old pastry.', date: 'Jun 2026', tag: 'Litware Weekly', url: '' },
          { title: 'Salt, in four countries', excerpt: 'An excerpt from The Salt Roads.', date: 'Feb 2026', tag: 'Book excerpt', url: '' },
          { title: 'The night markets of Lisbon', excerpt: '', date: 'Sep 2025', tag: 'Contoso Travel', url: '' },
        ],
      }, { variant: 'list', inNav: true, anchor: 'writing' }),
      S('text_block', {
        title: '',
        content: '“Mendes writes like a cartographer — every sentence puts you somewhere.” — *The Fabrikam Times*',
      }, { variant: 'large', tone: 'muted', spacing: 'normal' }),
      S('achievements', {
        eyebrow: '', title: 'Recognition', subtitle: '',
        items: [
          { title: 'Food Writer of the Year', issuer: 'Iberian Press Awards', date: '2026', description: '', url: '' },
          { title: 'The Salt Roads — shortlisted', issuer: 'Northwind Non-Fiction Prize', date: '2025', description: '', url: '' },
        ],
      }, { variant: 'list' }),
      S('newsletter', {
        title: 'The Pantry Letter', subtitle: 'A fortnightly note on what I’m reporting, reading and cooking.', buttonLabel: 'Subscribe', formAction: '', email: 'clara@example.com', note: 'Free. Unsubscribe any time.',
      }, { variant: 'card' }),
      S('contact', {
        eyebrow: '', title: 'Contact', subtitle: 'For commissions, speaking and rights enquiries.',
        email: 'clara@example.com', phone: '', location: '', formEnabled: false, formAction: '', submitLabel: 'Send',
      }, { variant: 'centered', inNav: true }),
      R('experience', {
        title: 'Experience',
        items: [
          { role: 'Contributing Writer', company: 'The Harbour Review', location: 'Porto', start: '2021', end: 'Present', description: 'Long-form features on food systems, fisheries and migration.' },
          { role: 'Staff Reporter', company: 'Litware Weekly', location: 'Lisbon', start: '2016', end: '2021', description: '- Covered food and agriculture policy\n- Launched the paper’s first data-driven investigations desk' },
        ],
      }),
      R('education', { title: 'Education', items: [{ degree: 'MA Journalism', school: 'NOVA University Lisbon', start: '2014', end: '2016', details: '' }] }),
    ],
  },

  {
    id: 'consultant',
    resume: { template: 'executive', font: 'sans', blocks: { services: { include: true } } },
    name: 'Consultant',
    category: 'Business',
    description: 'Built to convert: outcomes up front, social proof, clear packages and an FAQ.',
    bestFor: 'Freelancers, coaches, agencies of one',
    theme: { mode: 'light', neutral: 'cool', accent: 'forest', fonts: 'contemporary', radius: 'large', buttons: 'pill', width: 'normal' },
    settings: { siteName: 'Reyes Growth', nav: { show: true, ctaLabel: 'Book a call', ctaHref: '#contact' } },
    sections: [
      S('hero_banner', {
        eyebrow: 'Growth consulting for B2B SaaS',
        title: 'Find the 20% of your funnel that’s costing you 80% of revenue.',
        subtitle: 'I’m Daniel Reyes. I help Series A–C software companies fix activation and retention with research, experiments and honest numbers.',
        primaryLabel: 'Book a free diagnostic', primaryHref: '#contact', secondaryLabel: 'See packages', secondaryHref: '#pricing',
        image: u('1460925895917-afdab827c52f', 1200), imageAlt: 'Laptop showing growth charts',
      }, { variant: 'split' }),
      S('stats', {
        eyebrow: '', title: '', subtitle: '',
        items: [{ value: '34', label: 'companies advised' }, { value: '+41%', label: 'median activation lift' }, { value: '$12M', label: 'ARR influenced in 2026' }, { value: '9 yrs', label: 'in SaaS growth' }],
      }, { variant: 'row', tone: 'muted', spacing: 'compact' }),
      S('services', {
        eyebrow: 'What I do', title: 'Three ways in', subtitle: '',
        items: [
          { title: 'Funnel diagnostic', description: 'Two weeks of data review and user interviews. You get a ranked list of the leaks worth fixing.', price: '', icon: 'search' },
          { title: 'Experiment programme', description: 'I run your growth experiments end to end — hypothesis, design, analysis — alongside your team.', price: '', icon: 'chart' },
          { title: 'Fractional head of growth', description: 'Two days a week of senior growth leadership while you hire full-time.', price: '', icon: 'compass' },
        ],
      }, { variant: 'cards', inNav: true }),
      S('pricing', {
        eyebrow: 'Packages', title: 'Simple, fixed pricing', subtitle: 'No retainers you forget to cancel.',
        items: [
          { name: 'Diagnostic', price: '$6,500', period: 'fixed', description: 'Know exactly where to focus.', features: ['Data & analytics audit', '8 customer interviews', 'Prioritised roadmap', 'Readout with your leadership'], highlighted: false, ctaLabel: 'Book a diagnostic', ctaHref: '#contact' },
          { name: 'Programme', price: '$14,000', period: 'per month', description: 'Weekly experiments, measurable results.', features: ['Everything in Diagnostic', '2–4 experiments per month', 'Weekly reporting', 'Slack access'], highlighted: true, ctaLabel: 'Start a programme', ctaHref: '#contact' },
          { name: 'Fractional', price: '$18,000', period: 'per month', description: 'Senior leadership, part time.', features: ['Two days per week', 'Team hiring & coaching', 'Board-ready reporting'], highlighted: false, ctaLabel: 'Talk about fit', ctaHref: '#contact' },
        ],
        note: 'All prices exclude tax. Three-month minimum for monthly engagements.',
      }, { variant: 'cards', anchor: 'pricing', inNav: true }),
      S('testimonials', {
        eyebrow: 'Clients', title: 'What clients say', subtitle: '',
        items: [
          { quote: 'In six weeks Daniel found the onboarding step that was quietly killing our trials. Fixing it paid for the engagement ten times over.', name: 'Sofia Lindqvist', role: 'CEO, Tailspin Analytics', avatar: u('1544005313-94ddf0286df2', 200) },
          { quote: 'Straight talk, rigorous analysis, no buzzwords. Exactly what our team needed.', name: 'Marcus Webb', role: 'VP Growth, Litware', avatar: u('1500648767791-00dcc994a43e', 200) },
          { quote: 'Daniel taught us how to run experiments properly. We still use his playbook a year later.', name: 'Aiko Tanaka', role: 'Head of Product, Contoso', avatar: u('1534528741775-53994a69daeb', 200) },
        ],
      }, { variant: 'grid' }),
      S('faq', {
        eyebrow: '', title: 'Questions', subtitle: '',
        items: [
          { question: 'What size of company do you work with?', answer: 'Usually B2B SaaS between $2M and $50M ARR with at least some product analytics in place.' },
          { question: 'Do you need access to our data?', answer: 'Read-only access to your analytics and billing tools. I sign an NDA before we start.' },
          { question: 'How soon can you start?', answer: 'Typically within three weeks. Diagnostics can sometimes start sooner.' },
        ],
      }, { variant: 'accordion', tone: 'muted' }),
      S('cta', { title: 'Not sure where the leak is?', subtitle: 'A free 30-minute call is usually enough to tell.', primaryLabel: 'Book a free diagnostic call', primaryHref: '#contact', secondaryLabel: '', secondaryHref: '' }, { variant: 'centered', tone: 'accent' }),
      S('contact', {
        eyebrow: '', title: 'Book a call', subtitle: 'Tell me a little about your company and I’ll send a few times that work.',
        email: 'daniel@reyesgrowth.example', phone: '+1 (415) 555-0143', location: 'San Francisco · Remote', formEnabled: true, formAction: '', submitLabel: 'Request a call',
      }, { variant: 'split', inNav: true }),
      R('personal_info', { name: 'Daniel Reyes', title: 'Growth Consultant, B2B SaaS', bio: 'Nine years leading growth at SaaS companies. I help Series A–C teams fix activation and retention with research and rigorous experiments.', availability: '', location: 'San Francisco, CA', email: 'daniel@reyesgrowth.example', phone: '+1 (415) 555-0143', photo: '', resumeUrl: '' }),
      R('experience', {
        title: 'Experience',
        items: [
          { role: 'Founder & Principal', company: 'Reyes Growth', location: 'San Francisco', start: '2022', end: 'Present', description: '- Advised 34 SaaS companies on activation and retention\n- Median activation lift of 41% across engagements' },
          { role: 'VP Growth', company: 'Tailspin Analytics', location: 'San Francisco', start: '2019', end: '2022', description: '- Grew ARR from $8M to $31M\n- Built a 12-person growth team across product, data and lifecycle' },
          { role: 'Head of Growth', company: 'Litware', location: 'Austin', start: '2016', end: '2019', description: 'Led self-serve funnel from launch to 40% of new revenue.' },
        ],
      }),
      R('education', { title: 'Education', items: [{ degree: 'BS Economics', school: 'University of Texas at Austin', start: '2008', end: '2012', details: '' }] }),
      R('skills', { title: 'Skills', items: [
        { name: 'Experiment design', group: 'Growth' }, { name: 'Lifecycle marketing', group: 'Growth' }, { name: 'Pricing', group: 'Growth' },
        { name: 'SQL', group: 'Tools' }, { name: 'Amplitude', group: 'Tools' }, { name: 'HubSpot', group: 'Tools' },
      ] }),
    ],
  },

  {
    id: 'executive',
    resume: { template: 'executive', font: 'serif', showPhoto: false },
    name: 'Executive',
    category: 'Business',
    description: 'Restrained and authoritative. Leadership record, board roles and measurable outcomes.',
    bestFor: 'Executives, directors, board members',
    theme: { mode: 'light', neutral: 'cool', accent: 'ink', fonts: 'classic', radius: 'none', buttons: 'match', width: 'normal' },
    settings: { siteName: 'Margaret Chen', nav: { show: true, ctaLabel: '', ctaHref: '' } },
    sections: [
      S('personal_info', {
        photo: u('1534528741775-53994a69daeb', 700), name: 'Margaret Chen', title: 'Chief Operating Officer · Non-executive director',
        bio: 'Twenty years scaling operations in regulated industries — from a 40-person start-up to a 6,000-person public company. I care about clear decisions and teams that outlast me.',
        availability: '', location: 'Singapore', email: 'office@margaretchen.example', phone: '', resumeUrl: '',
      }, { variant: 'split' }),
      S('stats', {
        eyebrow: '', title: '', subtitle: '',
        items: [{ value: '6,000', label: 'people in my organisation' }, { value: '3×', label: 'revenue growth as COO' }, { value: '11', label: 'markets launched' }, { value: '2', label: 'board seats' }],
      }, { variant: 'row', tone: 'dark' }),
      S('experience', {
        eyebrow: '', title: 'Leadership', subtitle: '',
        items: [
          { role: 'Chief Operating Officer', company: 'Woodgrove Insurance', location: 'Singapore', start: '2021', end: 'Present', description: '- Operations, technology and customer service across 11 markets\n- Led the company through its 2023 IPO\n- Reduced claims cycle time by 46%' },
          { role: 'SVP Operations, APAC', company: 'Contoso Financial', location: 'Hong Kong', start: '2015', end: '2021', description: 'Built the regional operating model; grew the region from 3 to 9 countries.' },
          { role: 'Director, Strategy', company: 'Fabrikam Consulting', location: 'London', start: '2009', end: '2015', description: 'Advised insurers and banks on transformation programmes.' },
        ],
      }, { variant: 'table', inNav: true }),
      S('achievements', {
        eyebrow: '', title: 'Board & advisory', subtitle: '',
        items: [
          { title: 'Non-executive director', issuer: 'Litware Health (SGX: LWH)', date: '2024 — Present', description: 'Chair of the risk committee.', url: '' },
          { title: 'Advisory board', issuer: 'Women in Fintech Asia', date: '2020 — Present', description: '', url: '' },
          { title: 'COO of the Year', issuer: 'Asia Insurance Review', date: '2025', description: '', url: '' },
        ],
      }, { variant: 'list', tone: 'muted', inNav: true, anchor: 'board' }),
      S('education', {
        eyebrow: '', title: 'Education', subtitle: '',
        items: [
          { degree: 'MBA', school: 'INSEAD', start: '2007', end: '2008', details: '' },
          { degree: 'BSc Economics', school: 'London School of Economics', start: '2001', end: '2004', details: 'First-class honours' },
        ],
      }, { variant: 'list' }),
      S('contact', {
        eyebrow: '', title: 'Contact', subtitle: 'For board, speaking and advisory enquiries, please contact my office.',
        email: 'office@margaretchen.example', phone: '', location: 'Singapore', formEnabled: false, formAction: '', submitLabel: 'Send',
      }, { variant: 'split', tone: 'muted', inNav: true }),
    ],
  },

  {
    id: 'academic',
    resume: { template: 'classic', font: 'serif', blocks: { publications: { include: true, title: 'Selected publications' } }, order: ['summary', 'experience', 'education', 'publications', 'achievements', 'skills', 'projects', 'services'] },
    name: 'Researcher',
    category: 'Academic',
    description: 'Clear and scholarly. Publications, research timeline, grants and a lab location.',
    bestFor: 'Academics, PhD candidates, scientists',
    theme: { mode: 'light', neutral: 'cool', accent: 'cobalt', fonts: 'classic', radius: 'small', buttons: 'match', width: 'normal' },
    settings: { siteName: 'Dr. Amara Nwosu', nav: { show: true, ctaLabel: 'Contact', ctaHref: '#contact' } },
    sections: [
      S('personal_info', {
        photo: '', name: 'Dr. Amara Nwosu', title: 'Assistant Professor of Computational Biology',
        bio: 'My lab develops machine-learning methods for reading the regulatory genome — and applies them to understand rare childhood diseases.',
        availability: 'Recruiting PhD students for 2027', location: 'Department of Genomics, Northwind University', email: 'a.nwosu@northwind.example', phone: '', resumeUrl: '',
      }, { variant: 'split' }),
      S('about', {
        eyebrow: '', title: 'Research', subtitle: '',
        content: 'We combine deep learning with high-throughput functional assays to predict how non-coding variants change gene expression.\n\nCurrent projects focus on interpretable models, single-cell chromatin data and diagnostic tools for clinicians.',
        facts: [{ label: 'Lab size', value: '7 members' }, { label: 'Funding', value: 'NIH, Wellcome' }, { label: 'Office hours', value: 'Thursdays 14:00–16:00' }],
        image: '', imageAlt: '',
      }, { variant: 'split', inNav: true, anchor: 'research' }),
      S('blog_posts', {
        eyebrow: '', title: 'Selected publications', subtitle: '',
        items: [
          { title: 'Interpretable sequence models reveal enhancer grammar in neural crest cells', excerpt: 'Nwosu A, Park J, Ferreira L, et al. Nature Genetics 58, 211–224.', date: '2026', tag: 'Journal article', url: '' },
          { title: 'Variant effect prediction for rare-disease diagnosis', excerpt: 'Okafor M, Nwosu A. Annual Review of Genomics 27.', date: '2025', tag: 'Review', url: '' },
          { title: 'Single-cell chromatin atlases of the developing face', excerpt: 'Nwosu A, Lindqvist S, Tanaka A. Cell 188(4).', date: '2024', tag: 'Journal article', url: '' },
        ],
      }, { variant: 'list', inNav: true, anchor: 'publications' }),
      S('timeline', {
        eyebrow: '', title: 'Path', subtitle: '',
        items: [
          { date: '2023', title: 'Assistant Professor', description: 'Northwind University' },
          { date: '2019', title: 'Postdoctoral fellow', description: 'Fabrikam Institute — functional genomics' },
          { date: '2019', title: 'PhD, Computational Biology', description: 'Contoso University' },
        ],
      }, { variant: 'vertical', tone: 'muted' }),
      S('achievements', {
        eyebrow: '', title: 'Grants & awards', subtitle: '',
        items: [
          { title: 'Early Career Investigator Award', issuer: 'Society for Computational Genomics', date: '2026', description: '', url: '' },
          { title: 'R01 — Regulatory variants in craniofacial disorders', issuer: 'National Institutes of Health', date: '2025–2030', description: '', url: '' },
        ],
      }, { variant: 'list' }),
      S('contact', {
        eyebrow: '', title: 'Get in touch', subtitle: 'Prospective students: please include a CV and a short note on your interests.',
        email: 'a.nwosu@northwind.example', phone: '', location: 'Room 4.12, Genomics Building', formEnabled: false, formAction: '', submitLabel: 'Send',
      }, { variant: 'split', inNav: true }),
      S('map_location', { title: 'Find the lab', address: 'Cambridge, Massachusetts', note: 'Genomics Building, fourth floor. Visitors sign in at the front desk.', zoom: 13 }, { variant: 'split', tone: 'muted' }),
      R('experience', {
        title: 'Academic appointments',
        items: [
          { role: 'Assistant Professor of Computational Biology', company: 'Northwind University', location: 'Cambridge, MA', start: '2023', end: 'Present', description: '- Principal investigator, Nwosu Lab (7 members)\n- Teach graduate Machine Learning for Genomics' },
          { role: 'Postdoctoral Fellow', company: 'Fabrikam Institute', location: 'Boston, MA', start: '2019', end: '2023', description: 'Functional genomics of craniofacial development; developed interpretable sequence models.' },
        ],
      }),
      R('education', {
        title: 'Education',
        items: [
          { degree: 'PhD, Computational Biology', school: 'Contoso University', start: '2014', end: '2019', details: 'Thesis: Learning the grammar of enhancers' },
          { degree: 'BSc Biochemistry (First Class)', school: 'University of Lagos', start: '2010', end: '2014', details: '' },
        ],
      }),
      R('skills', { title: 'Skills', items: [
        { name: 'Python', group: 'Computational' }, { name: 'PyTorch', group: 'Computational' }, { name: 'R / Bioconductor', group: 'Computational' },
        { name: 'Single-cell genomics', group: 'Methods' }, { name: 'MPRA', group: 'Methods' }, { name: 'ATAC-seq', group: 'Methods' },
      ] }),
    ],
  },

  {
    id: 'student',
    resume: { template: 'modern', font: 'sans', order: ['summary', 'education', 'experience', 'projects', 'skills', 'achievements', 'publications', 'services'] },
    name: 'Graduate',
    category: 'Tech',
    description: 'Bright and modern. Puts projects and skills first when experience is still growing.',
    bestFor: 'Students, bootcamp grads, career changers',
    theme: { mode: 'light', neutral: 'cool', accent: 'violet', fonts: 'grotesk', radius: 'large', buttons: 'pill', width: 'normal' },
    settings: { siteName: 'Leo Park', nav: { show: true, ctaLabel: 'Hire me', ctaHref: '#contact' } },
    sections: [
      S('hero_banner', {
        eyebrow: 'CS student · graduating May 2027',
        title: 'Hi, I’m Leo. I like building things people actually use.',
        subtitle: 'Final-year computer science student at Contoso University, looking for a new-grad software role. Two internships, one hackathon win, a lot of side projects.',
        primaryLabel: 'See my projects', primaryHref: '#work', secondaryLabel: 'Get in touch', secondaryHref: '#contact',
      }),
      S('projects', {
        eyebrow: '', title: 'Projects', subtitle: '',
        items: [
          { title: 'StudySwap', description: 'Marketplace for second-hand textbooks on campus. 1,400 students signed up in the first semester.', role: 'Full-stack', year: '2026', tags: ['Next.js', 'Supabase', 'Stripe'], liveUrl: 'https://example.com', repoUrl: 'https://github.com' },
          { title: 'Bus Buddy', description: 'Real-time campus shuttle tracker. Won first place at HackContoso 2025.', role: 'Mobile', year: '2025', tags: ['React Native', 'Maps API'], liveUrl: '', repoUrl: 'https://github.com' },
          { title: 'Tiny Lisp', description: 'A Lisp interpreter in 600 lines of Python, written to understand how languages work.', role: 'Solo', year: '2025', tags: ['Python', 'Compilers'], liveUrl: '', repoUrl: 'https://github.com' },
          { title: 'Plant-watering bot', description: 'Raspberry Pi + soil sensors that text me when my plants are thirsty.', role: 'Hardware', year: '2024', tags: ['Raspberry Pi', 'Twilio'], liveUrl: '', repoUrl: 'https://github.com' },
        ],
      }, { variant: 'grid', inNav: true, anchor: 'work' }),
      S('skills', {
        eyebrow: '', title: 'Skills', subtitle: '',
        items: ['TypeScript', 'React', 'Next.js', 'Python', 'Java', 'SQL', 'Git', 'Docker', 'Figma'].map((name) => ({ name, group: '', level: 70 })),
      }, { variant: 'chips', tone: 'muted' }),
      S('experience', {
        eyebrow: '', title: 'Experience', subtitle: '',
        items: [
          { role: 'Software Engineering Intern', company: 'Litware', location: 'Seattle', start: 'Summer 2026', end: '', description: '- Shipped a bulk-export feature used by 300+ enterprise customers\n- Wrote my first design doc (and survived the review)' },
          { role: 'Frontend Intern', company: 'Tailspin Toys', location: 'Remote', start: 'Summer 2025', end: '', description: 'Rebuilt the checkout page in React; improved Lighthouse score from 61 to 94.' },
        ],
      }, { variant: 'timeline', inNav: true }),
      S('education', {
        eyebrow: '', title: 'Education', subtitle: '',
        items: [{ degree: 'BSc Computer Science', school: 'Contoso University', start: '2023', end: '2027', details: 'GPA 3.8 · Dean’s list · TA for Data Structures' }],
      }, { variant: 'cards' }),
      S('contact', {
        eyebrow: '', title: 'Let’s talk', subtitle: 'Recruiting for new-grad roles? I’d love to hear from you.',
        email: 'leo.park@example.edu', phone: '', location: 'Seattle, WA', formEnabled: true, formAction: '', submitLabel: 'Send',
      }, { variant: 'split', tone: 'muted', inNav: true }),
      S('social_links', {
        title: 'Find me online',
        items: [{ platform: 'github', url: 'https://github.com', label: '' }, { platform: 'linkedin', url: 'https://linkedin.com', label: '' }, { platform: 'dev', url: 'https://dev.to', label: '' }],
      }, { variant: 'list', spacing: 'compact' }),
    ],
  },

  {
    id: 'studio',
    resume: { template: 'modern', font: 'sans', blocks: { services: { include: true } } },
    name: 'Studio',
    category: 'Design',
    description: 'For small studios and collectives: bold cover, services, team and location.',
    bestFor: 'Studios, agencies, collectives',
    theme: { mode: 'light', neutral: 'warm', accent: 'saffron', fonts: 'grotesk', radius: 'medium', buttons: 'match', width: 'wide' },
    settings: { siteName: 'Studio Halden', nav: { show: true, ctaLabel: 'Start a project', ctaHref: '#contact' } },
    sections: [
      S('hero_banner', {
        eyebrow: 'Brand & digital studio — Copenhagen',
        title: 'We make brands that look like they mean it.',
        subtitle: 'Studio Halden is a team of five designers and developers working with cultural institutions and ambitious start-ups.',
        primaryLabel: 'Our work', primaryHref: '#work', secondaryLabel: 'Say hello', secondaryHref: '#contact',
        image: u('1572044162444-ad60f128bdea', 2000), imageAlt: 'Colourful abstract design work on a wall',
      }, { variant: 'cover' }),
      S('projects', {
        eyebrow: '', title: 'Recent projects', subtitle: '',
        items: [
          { title: 'Alpine Ski House — rebrand', description: 'New identity, signage and booking site for a 60-year-old family resort.', role: 'Identity, web', year: '2026', image: u('1561736778-92e52a7769ef'), imageAlt: 'Brand identity sketches', tags: ['Identity', 'Web'], liveUrl: '', repoUrl: '' },
          { title: 'Fabrikam Museum of Design', description: 'Exhibition graphics and a digital guide for the spring show.', role: 'Exhibition', year: '2025', image: u('1559056199-641a0ac8b55e'), imageAlt: 'Design layouts pinned to a board', tags: ['Exhibition', 'App'], liveUrl: '', repoUrl: '' },
          { title: 'Contoso Coffee', description: 'Packaging and e-commerce for a roastery’s first retail line.', role: 'Packaging, e-commerce', year: '2025', image: u('1517248135467-4c7edcad34c4'), imageAlt: 'Warmly lit café interior', tags: ['Packaging', 'Shopify'], liveUrl: '', repoUrl: '' },
        ],
      }, { variant: 'grid', inNav: true, anchor: 'work' }),
      S('services', {
        eyebrow: '', title: 'What we do', subtitle: '',
        items: [
          { title: 'Identity', description: 'Naming, logos, type and the systems that hold them together.', price: '', icon: 'palette' },
          { title: 'Digital', description: 'Websites and apps, designed and built in-house.', price: '', icon: 'globe' },
          { title: 'Spaces', description: 'Wayfinding, signage and exhibition graphics.', price: '', icon: 'compass' },
        ],
      }, { variant: 'numbered', tone: 'dark', inNav: true }),
      S('team', {
        eyebrow: '', title: 'The people', subtitle: '',
        items: [
          { name: 'Freja Halden', role: 'Founder, creative director', photo: u('1494790108377-be9c29b29330', 500), bio: '', url: '' },
          { name: 'Mads Østergaard', role: 'Design director', photo: u('1507003211169-0a1dd7228f2d', 500), bio: '', url: '' },
          { name: 'Yuki Sato', role: 'Lead developer', photo: u('1544005313-94ddf0286df2', 500), bio: '', url: '' },
          { name: 'Oliver Brandt', role: 'Designer', photo: u('1500648767791-00dcc994a43e', 500), bio: '', url: '' },
        ],
      }, { variant: 'grid', inNav: true }),
      S('testimonials', {
        eyebrow: '', title: '', subtitle: '',
        items: [{ quote: 'Halden understood our history better than we did — and then gave us a future.', name: 'Ingrid Berg', role: 'Director, Alpine Ski House', avatar: '' }],
      }, { variant: 'spotlight', tone: 'muted' }),
      S('contact', {
        eyebrow: '', title: 'Start a project', subtitle: 'We take on four to six projects a year. Tell us about yours.',
        email: 'hej@studiohalden.example', phone: '+45 31 55 01 22', location: 'Jægersborggade 14, Copenhagen', formEnabled: true, formAction: '', submitLabel: 'Send enquiry',
      }, { variant: 'split', inNav: true }),
      S('map_location', { title: 'Visit the studio', address: 'Jægersborggade, Copenhagen', note: 'Open by appointment, Monday to Thursday.', zoom: 15 }, { variant: 'wide', spacing: 'compact' }),
      R('personal_info', { name: 'Freja Halden', title: 'Founder & Creative Director, Studio Halden', bio: 'Brand and digital designer leading a five-person studio in Copenhagen, working with cultural institutions and ambitious start-ups.', availability: '', location: 'Copenhagen, Denmark', email: 'hej@studiohalden.example', phone: '+45 31 55 01 22', photo: '', resumeUrl: '' }),
      R('experience', {
        title: 'Experience',
        items: [
          { role: 'Founder & Creative Director', company: 'Studio Halden', location: 'Copenhagen', start: '2018', end: 'Present', description: '- Identity and digital work for Alpine Ski House, Fabrikam Museum of Design and Contoso Coffee\n- Grew the studio to five people' },
          { role: 'Senior Designer', company: 'Contoso Agency', location: 'Copenhagen', start: '2013', end: '2018', description: 'Brand systems for retail and hospitality clients.' },
        ],
      }),
    ],
  },

  {
    id: 'minimal',
    resume: { template: 'compact', font: 'sans' },
    name: 'One-pager',
    category: 'Essentials',
    description: 'The essentials on one quiet page: who you are, what you’ve done, how to reach you.',
    bestFor: 'Anyone who wants to be online by tonight',
    theme: { mode: 'light', neutral: 'cool', accent: 'indigo', fonts: 'soft', radius: 'medium', buttons: 'match', width: 'narrow' },
    settings: { siteName: '', nav: { show: false, ctaLabel: '', ctaHref: '' } },
    sections: [
      S('personal_info', {}, { variant: 'split' }),
      S('about', { title: 'About', facts: [] }, { variant: 'split' }),
      S('experience', {}, { variant: 'table' }),
      S('skills', {}, { variant: 'chips' }),
      S('contact', { formEnabled: false }, { variant: 'centered', tone: 'muted' }),
    ],
  },
];

export const TEMPLATE_CATEGORIES = ['All', ...Array.from(new Set(TEMPLATES.map((t) => t.category)))];

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id) || null;
}
