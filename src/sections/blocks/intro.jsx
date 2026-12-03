import { LuMail, LuPhone, LuMapPin, LuFileText } from 'react-icons/lu';
import { Section, Container, Eyebrow, Btn, Img, Prose, Avatar, has, useSite, Editable } from '../kit';
import { toneStyle } from '../../lib/theme';
import { cx, href } from '../../lib/utils';

function Ctas({ d, className }) {
  if (!d.primaryLabel && !d.secondaryLabel) return null;
  return (
    <div className={cx('flex flex-wrap gap-3', className)}>
      <Btn label={d.primaryLabel} to={d.primaryHref} />
      <Btn label={d.secondaryLabel} to={d.secondaryHref} kind="secondary" />
    </div>
  );
}

export function Hero({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const { tokens } = useSite();

  if (v === 'cover') {
    // Image band is always rendered on the dark tone so overlaid text stays legible.
    return (
      <Section section={section} flush className="overflow-hidden">
        <div className="relative isolate flex min-h-[78vh] items-end" style={tokens ? toneStyle(tokens, 'dark') : undefined}>
          <div className="absolute inset-0 -z-10 bg-site-bg">
            {d.image && <img src={d.image} alt={d.imageAlt || ''} className="h-full w-full object-cover opacity-60" style={d.imagePos ? { objectPosition: d.imagePos } : undefined} />}
            <div className="absolute inset-0 bg-gradient-to-t from-[rgb(var(--s-bg))] via-[rgb(var(--s-bg)/0.55)] to-[rgb(var(--s-bg)/0.15)]" />
          </div>
          <Container className="pb-16 pt-40 text-site-text md:pb-24">
            <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
            <Editable section={section} field="title" as="h1" className="block site-heading max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{d.title}</Editable>
            {d.subtitle && <Editable section={section} field="subtitle" as="p" multiline className="block mt-6 max-w-2xl text-lg leading-relaxed text-site-muted md:text-xl">{d.subtitle}</Editable>}
            <Ctas d={d} className="mt-10" />
          </Container>
        </div>
      </Section>
    );
  }

  if (v === 'split') {
    return (
      <Section section={section}>
        <Container className="grid items-center gap-12 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
          <div>
            <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
            <Editable section={section} field="title" as="h1" className="block site-heading text-[2.5rem] leading-[1.04] md:text-6xl">{d.title}</Editable>
            {d.subtitle && <Editable section={section} field="subtitle" as="p" multiline className="block mt-6 max-w-xl text-lg leading-relaxed text-site-muted">{d.subtitle}</Editable>}
            <Ctas d={d} className="mt-9" />
          </div>
          <Img src={d.image} pos={d.imagePos} alt={d.imageAlt} label="Hero image" className="aspect-[4/5] w-full rounded-site-lg" />
        </Container>
      </Section>
    );
  }

  return (
    <Section section={section} className="pt-24 md:pt-36">
      <Container>
        <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
        <Editable section={section} field="title" as="h1" className="block site-heading max-w-5xl text-[2.6rem] leading-[1.02] md:text-[5.25rem]">{d.title}</Editable>
        {d.subtitle && <Editable section={section} field="subtitle" as="p" multiline className="block mt-7 max-w-2xl text-lg leading-relaxed text-site-muted md:text-xl">{d.subtitle}</Editable>}
        <Ctas d={d} className="mt-10" />
      </Container>
    </Section>
  );
}

function ContactRow({ d, center }) {
  const items = [
    d.location && { icon: LuMapPin, text: d.location },
    d.email && { icon: LuMail, text: d.email, to: `mailto:${d.email}` },
    d.phone && { icon: LuPhone, text: d.phone, to: `tel:${d.phone.replace(/[^\d+]/g, '')}` },
  ].filter(Boolean);
  if (!items.length && !d.resumeUrl) return null;
  return (
    <ul className={cx('flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-site-muted', center && 'justify-center')}>
      {items.map(({ icon: Icon, text, to }) => (
        <li key={text} className="inline-flex items-center gap-2">
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
          {to ? <a href={to} className="hover:text-site-text hover:underline underline-offset-4">{text}</a> : text}
        </li>
      ))}
      {d.resumeUrl && (
        <li className="inline-flex items-center gap-2">
          <LuFileText aria-hidden="true" className="h-4 w-4" />
          <a href={href(d.resumeUrl)} target="_blank" rel="noopener noreferrer" className="font-medium text-site-accent-text hover:underline underline-offset-4">Résumé ↗</a>
        </li>
      )}
    </ul>
  );
}

function Badge({ children }) {
  if (!children) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-site-border bg-site-card px-3 py-1 text-[13px] font-medium text-site-text">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
      {children}
    </span>
  );
}

export function Profile({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const photo = (cls) => <Avatar src={d.photo} pos={d.photoPos} name={d.name} alt={d.name ? `Portrait of ${d.name}` : ''} className={cx('text-3xl', cls)} />;

  if (v === 'centered') {
    return (
      <Section section={section} className="text-center">
        <Container narrow>
          <div className="flex flex-col items-center">
            {photo('h-28 w-28 rounded-full')}
            <div className="mt-6"><Badge>{d.availability}</Badge></div>
            <Editable section={section} field="name" as="h1" className="block site-heading mt-5 text-4xl leading-tight md:text-6xl">{d.name}</Editable>
            {d.title && <Editable section={section} field="title" as="p" className="block mt-3 text-xl text-site-muted">{d.title}</Editable>}
            {d.bio && <Editable section={section} field="bio" as="p" multiline className="block mt-6 max-w-xl text-[17px] leading-relaxed">{d.bio}</Editable>}
            <div className="mt-8"><ContactRow d={d} center /></div>
          </div>
        </Container>
      </Section>
    );
  }

  if (v === 'card') {
    return (
      <Section section={section}>
        <Container>
          <div className="site-card flex flex-col gap-8 p-8 md:flex-row md:items-center md:p-12">
            {photo('h-32 w-32 shrink-0 rounded-site')}
            <div className="min-w-0">
              <Badge>{d.availability}</Badge>
              <Editable section={section} field="name" as="h1" className="block site-heading mt-4 text-3xl leading-tight md:text-5xl">{d.name}</Editable>
              {d.title && <Editable section={section} field="title" as="p" className="block mt-2 text-lg text-site-muted">{d.title}</Editable>}
              {d.bio && <Editable section={section} field="bio" as="p" multiline className="block mt-4 max-w-2xl leading-relaxed">{d.bio}</Editable>}
              <div className="mt-6"><ContactRow d={d} /></div>
            </div>
          </div>
        </Container>
      </Section>
    );
  }

  return (
    <Section section={section} className="pt-20 md:pt-28">
      <Container className="grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-16">
        {photo('h-40 w-40 rounded-site-lg md:h-64 md:w-64')}
        <div>
          <Badge>{d.availability}</Badge>
          <Editable section={section} field="name" as="h1" className="block site-heading mt-5 text-[2.6rem] leading-[1.04] md:text-6xl">{d.name}</Editable>
          {d.title && <Editable section={section} field="title" as="p" className="block mt-3 text-xl text-site-muted md:text-2xl">{d.title}</Editable>}
          {d.bio && <Editable section={section} field="bio" as="p" multiline className="block mt-6 max-w-2xl text-[17px] leading-relaxed">{d.bio}</Editable>}
          <div className="mt-8"><ContactRow d={d} /></div>
        </div>
      </Container>
    </Section>
  );
}

function Facts({ facts }) {
  if (!has(facts)) return null;
  return (
    <dl className="mt-10 grid gap-x-8 gap-y-5 border-t border-site-border pt-8 sm:grid-cols-3">
      {facts.map((f) => (
        <div key={f.id || f.label}>
          <dt className="text-[13px] text-site-muted">{f.label}</dt>
          <dd className="mt-1 font-medium">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function About({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const heading = (
    <>
      <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
      {d.title && <Editable section={section} field="title" as="h2" className="block site-heading text-[2rem] leading-[1.08] md:text-[2.75rem]">{d.title}</Editable>}
      {d.subtitle && <Editable section={section} field="subtitle" as="p" multiline className="block mt-4 text-lg text-site-muted">{d.subtitle}</Editable>}
    </>
  );

  if (v === 'centered') {
    return (
      <Section section={section} className="text-center">
        <Container narrow>
          {heading}
          <Prose text={d.content} className="mt-8 text-lg leading-relaxed md:text-xl" />
          <div className="text-left"><Facts facts={d.facts} /></div>
        </Container>
      </Section>
    );
  }

  if (v === 'image') {
    return (
      <Section section={section}>
        <Container className="grid items-start gap-12 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
          <Img src={d.image} pos={d.imagePos} alt={d.imageAlt} label="Portrait" className="aspect-[4/5] w-full rounded-site-lg" />
          <div>
            {heading}
            <Prose text={d.content} className="mt-8 text-[17px] leading-relaxed" />
            <Facts facts={d.facts} />
          </div>
        </Container>
      </Section>
    );
  }

  return (
    <Section section={section}>
      <Container className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
        <div>{heading}</div>
        <div>
          <Prose text={d.content} className="text-[17px] leading-relaxed md:text-lg" />
          <Facts facts={d.facts} />
        </div>
      </Container>
    </Section>
  );
}
