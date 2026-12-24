// "Ready to publish?" checklist. Each check returns concrete, fixable items.
import { SECTIONS, getDef, sectionLabel } from '../sections/registry';
import { isSampleEmail, leftoverItems } from './sample';


/** Every link a visitor could click in a section: { label, href, button } */
function linksOf(section) {
  const out = [];
  const read = (fields, data) => {
    for (const f of fields) {
      if (f.type === 'list') (data[f.key] || []).forEach((it) => read(f.itemFields || [], it));
      else if (f.type === 'url' && f.key !== 'formAction') {
        const labelKey = f.key.endsWith('Href') ? f.key.replace(/Href$/, 'Label') : null;
        const button = labelKey ? (data[labelKey] || '').trim() : '';
        // A button without a label isn't rendered, so its link doesn't matter
        if (!labelKey || button) out.push({ label: button || (data.title || data.name || f.label || '').trim(), href: (data[f.key] || '').trim(), button: !!button });
      }
    }
  };
  read(getDef(section.type)?.fields || [], section.data);
  return out;
}

export function analyse(project) {
  const checks = [];
  const visible = project.sections.filter((s) => !s.hidden);
  const add = (id, level, title, detail, sectionId, fix) => checks.push({ id, level, title, detail, sectionId, fix });

  if (!visible.length) add('empty', 'error', 'Your page is empty', 'Add a Hero or Profile section to get started.', null, 'add');

  const intro = visible.find((s) => s.type === 'hero_banner' || s.type === 'personal_info');
  if (visible.length && !intro) add('intro', 'warn', 'No introduction', 'Visitors decide in seconds. Start with a Hero or Profile section.', null, 'add');

  const profile = visible.find((s) => s.type === 'personal_info');
  if (profile && /^your name$/i.test(profile.data.name || '')) add('name', 'error', 'Add your name', 'The Profile section still says “Your Name”.', profile.id);

  // Untouched template sections
  const untouched = visible.filter((s) => !s.touched && !['divider', 'spacer'].includes(s.type));
  untouched.forEach((s) =>
    add(`sample-${s.id}`, 'warn', `“${sectionLabel(s)}” still has sample content`, 'Replace the example text with your own, or hide the section.', s.id)
  );

  // Edited sections where some of the template's entries were left in
  visible.forEach((s) => {
    const left = leftoverItems(project, s);
    if (left.length) add(`leftover-${s.id}`, 'warn', `${left.length} sample entr${left.length > 1 ? 'ies' : 'y'} left in “${sectionLabel(s)}”`, 'You’ve edited this section, but part of it is still from the template.', s.id);
  });

  // Contact path
  const emails = [];
  visible.forEach((s) => s.data.email && emails.push(s.data.email));
  if (!visible.some((s) => s.type === 'contact' || s.type === 'personal_info' || s.type === 'social_links')) {
    add('contact', 'warn', 'No way to contact you', 'Add a Contact section so visitors can reach you.', null, 'add');
  }
  if (emails.some(isSampleEmail)) {
    const s = visible.find((x) => x.data.email && isSampleEmail(x.data.email));
    add('email', 'error', 'Placeholder email address', `“${s.data.email}” in ${sectionLabel(s)} is an example address.`, s.id);
  }

  // Images without alt text
  let missingAlt = 0;
  let firstAlt = null;
  visible.forEach((s) => {
    const d = s.data;
    if (d.image && !d.imageAlt && !d.alt) {
      missingAlt++;
      firstAlt ||= s.id;
    }
    ['items'].forEach((k) =>
      (d[k] || []).forEach((it) => {
        if (it.image && !it.imageAlt && !it.alt && s.type !== 'logos' && s.type !== 'blog_posts') {
          missingAlt++;
          firstAlt ||= s.id;
        }
      })
    );
  });
  if (missingAlt) add('alt', 'warn', `${missingAlt} image${missingAlt > 1 ? 's' : ''} without a description`, 'Alt text helps screen-reader users and search engines.', firstAlt);

  // Empty links
  const social = visible.find((s) => s.type === 'social_links');
  const emptySocial = (social?.data.items || []).filter((l) => !l.url).length;
  if (emptySocial) add('social', 'warn', `${emptySocial} social link${emptySocial > 1 ? 's are' : ' is'} missing a URL`, 'Links without a URL are hidden on your published site.', social.id);

  const video = visible.find((s) => s.type === 'video_showcase' && (s.data.items || []).some((v) => !v.url));
  if (video) add('video', 'warn', 'A video has no link', 'Paste a YouTube, Vimeo or Loom URL.', video.id);

  // SEO
  const seo = project.settings?.seo || {};
  if (!seo.description?.trim()) add('seo-desc', 'warn', 'No search description', 'Write one or two sentences shown in Google results and link previews.', null, 'settings');
  else if (seo.description.length > 170) add('seo-long', 'info', 'Search description is long', `${seo.description.length} characters. Google shows about 155.`, null, 'settings');
  if (!seo.title?.trim()) add('seo-title', 'info', 'Using your site name as the page title', 'Set a custom title in Settings if you want something more descriptive.', null, 'settings');

  // Links that would do nothing on the published page
  const anchors = visible.map((s) => s.style?.anchor).filter(Boolean);
  const reachable = new Set([...anchors, 'top', 'main-content']);
  const missing = (h) => h.length > 1 && h.startsWith('#') && !reachable.has(h.slice(1));
  visible.forEach((s) => {
    linksOf(s).forEach((l, i) => {
      if (l.button && (!l.href || l.href === '#')) add(`link-${s.id}-${i}`, 'warn', `“${l.label}” doesn’t go anywhere`, `Give this button in ${sectionLabel(s)} a link, or clear its text to remove it.`, s.id);
      else if (missing(l.href)) add(`link-${s.id}-${i}`, 'warn', `“${l.label}” points to a missing section`, `No visible section on this page is linked as ${l.href}.`, s.id);
    });
  });
  const nav = project.settings?.nav;
  const navHref = nav?.ctaHref?.trim() || '#contact'; // the renderer's default
  if (nav?.show !== false && nav?.ctaLabel?.trim() && (navHref === '#' || missing(navHref))) {
    add('nav-cta', 'warn', 'The menu button doesn’t go anywhere', `“${nav.ctaLabel}” links to ${navHref}, which isn’t a visible section on this page.`, null, 'settings');
  }
  const twin = visible.find((s, i) => s.style?.anchor && anchors.indexOf(s.style.anchor) !== anchors.lastIndexOf(s.style.anchor) && visible.findIndex((x) => x.style?.anchor === s.style.anchor) < i);
  if (twin) add('anchor-twin', 'warn', `Two sections are both linked as #${twin.style.anchor}`, 'Links always open the first one. Change this section’s link under Layout & style.', twin.id);

  // Hidden sections
  const hidden = project.sections.filter((s) => s.hidden).length;
  if (hidden) add('hidden', 'info', `${hidden} hidden section${hidden > 1 ? 's' : ''}`, 'Hidden sections are not published on the website, but can still appear on your résumé.', null);

  const score = checks.filter((c) => c.level === 'error').length * 2 + checks.filter((c) => c.level === 'warn').length;
  return { checks, blocking: checks.filter((c) => c.level !== 'info').length, score };
}

export const sectionCount = () => Object.keys(SECTIONS).length;
