import { LuMail, LuPhone, LuMapPin, LuFileText } from 'react-icons/lu';
import { Section, Container, Eyebrow, Btn, Img, Prose, Avatar, has, useSite, Editable, Item, AddItem, useImageBind } from '../kit';
import { toneStyle } from '../../lib/theme';
import { cx, href } from '../../lib/utils';

function Ctas({ d, section, className }) {
  if (!d.primaryLabel && !d.secondaryLabel) return null;
  return (
    <div className={cx('flex flex-wrap gap-3', className)}>
      <Btn label={d.primaryLabel} to={d.primaryHref} section={section} field="primaryLabel" />
      <Btn label={d.secondaryLabel} to={d.secondaryHref} kind="secondary" section={section} field="secondaryLabel" />
    </div>
  );
}

function CoverImage({ section, d }) {
  const pick = useImageBind({ section, field: 'image' });
  return d.image ? <img {...pick} src={d.image} alt={d.imageAlt || ''} className="h-full w-full object-cover opacity-60" style={d.imagePos ? { objectPosition: d.imagePos } : undefined} /> : null;
}

export function Hero({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const { tokens } = useSite();
  const title = (cls) => <Editable section={section} field="title" as="h1" required multiline placeholder="What you do, in one sentence" className={cls}>{d.title}</Editable>;
  const subtitle = (cls) => <Editable section={section} field="subtitle" as="p" multiline placeholder="Supporting text (optional)" className={cls}>{d.subtitle}</Editable>;

  if (v === 'cover') {
    // Image band is always rendered on the dark tone so overlaid text stays legible.
    return (
      <Section section={section} flush className="overflow-hidden">
        <div className="relative isolate flex min-h-[78vh] items-end" style={tokens ? toneStyle(tokens, 'dark') : undefined}>
          <div className="absolute inset-0 -z-10 bg-site-bg">
            <CoverImage section={section} d={d} />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgb(var(--s-bg))] via-[rgb(var(--s-bg)/0.55)] to-[rgb(var(--s-bg)/0.15)]" />
          </div>
          <Container className="pb-16 pt-40 text-site-text md:pb-24">
            <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
            {title('block site-heading max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl')}
            {subtitle('block mt-6 max-w-2xl text-lg leading-relaxed text-site-muted md:text-xl')}
            <Ctas d={d} section={section} className="mt-10" />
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
            {title('block site-heading text-[2.5rem] leading-[1.04] md:text-6xl')}
            {subtitle('block mt-6 max-w-xl text-lg leading-relaxed text-site-muted')}
            <Ctas d={d} section={section} className="mt-9" />
          </div>
          <Img src={d.image} pos={d.imagePos} alt={d.imageAlt} label="Hero image" bind={{ section }} className="aspect-[4/5] w-full rounded-site-lg" />
        </Container>
      </Section>
    );
  }

  return (
    <Section section={section} className="pt-24 md:pt-36">
      <Container>
        <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
        {title('block site-heading max-w-5xl text-[2.6rem] leading-[1.02] md:text-[5.25rem]')}
        {subtitle('block mt-7 max-w-2xl text-lg leading-relaxed text-site-muted md:text-xl')}
        <Ctas d={d} section={section} className="mt-10" />
      </Container>
    </Section>
  );
}

function ContactRow({ d, section, center }) {
  const { mode } = useSite();
  const editing = mode === 'edit';
  const items = [
    { key: 'location', icon: LuMapPin, text: d.location },
    { key: 'email', icon: LuMail, text: d.email, to: d.email && `mailto:${d.email}` },
    { key: 'phone', icon: LuPhone, text: d.phone, to: d.phone && `tel:${d.phone.replace(/[^\d+]/g, '')}` },
  ].filter((x) => x.text);
  if (!items.length && !d.resumeUrl) return null;
  return (
    <ul className={cx('flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-site-muted', center && 'justify-center')}>
      {items.map(({ key, icon: Icon, text, to }) => (
        <li key={key} className="inline-flex items-center gap-2">
          <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
          {editing ? (
            <Editable section={section} field={key}>{text}</Editable>
          ) : to ? (
            <a href={to} className="hover:text-site-text hover:underline underline-offset-4">{text}</a>
          ) : (
            text
          )}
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

function Badge({ section, value }) {
  const { mode, edit } = useSite();
  if (!value && !(mode === 'edit' && edit?.selectedId === section.id)) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-site-border bg-site-card px-3 py-1 text-[13px] font-medium text-site-text">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
      <Editable section={section} field="availability" placeholder="Status, e.g. Open to new roles">{value}</Editable>
    </span>
  );
}

export function Profile({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const photo = (cls) => <Avatar src={d.photo} pos={d.photoPos} name={d.name} alt={d.name ? `Portrait of ${d.name}` : ''} bind={{ section, field: 'photo' }} className={cx('text-3xl', cls)} />;
  const name = (cls) => <Editable section={section} field="name" as="h1" required placeholder="Your name" className={cls}>{d.name}</Editable>;
  const role = (cls) => <Editable section={section} field="title" as="p" placeholder="Role or headline" className={cls}>{d.title}</Editable>;
  const bio = (cls) => <Editable section={section} field="bio" as="p" multiline placeholder="A short bio" className={cls}>{d.bio}</Editable>;

  if (v === 'centered') {
    return (
      <Section section={section} className="text-center">
        <Container narrow>
          <div className="flex flex-col items-center">
            {photo('h-28 w-28 rounded-full')}
            <div className="mt-6"><Badge section={section} value={d.availability} /></div>
            {name('block site-heading mt-5 text-4xl leading-tight md:text-6xl')}
            {role('block mt-3 text-xl text-site-muted')}
            {bio('block mt-6 max-w-xl text-[17px] leading-relaxed')}
            <div className="mt-8"><ContactRow d={d} section={section} center /></div>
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
              <Badge section={section} value={d.availability} />
              {name('block site-heading mt-4 text-3xl leading-tight md:text-5xl')}
              {role('block mt-2 text-lg text-site-muted')}
              {bio('block mt-4 max-w-2xl leading-relaxed')}
              <div className="mt-6"><ContactRow d={d} section={section} /></div>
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
          <Badge section={section} value={d.availability} />
          {name('block site-heading mt-5 text-[2.6rem] leading-[1.04] md:text-6xl')}
          {role('block mt-3 text-xl text-site-muted md:text-2xl')}
          {bio('block mt-6 max-w-2xl text-[17px] leading-relaxed')}
          <div className="mt-8"><ContactRow d={d} section={section} /></div>
        </div>
      </Container>
    </Section>
  );
}

function Facts({ section }) {
  const facts = section.data.facts;
  const { mode, edit } = useSite();
  if (!has(facts) && !(mode === 'edit' && edit?.selectedId === section.id)) return null;
  return (
    <>
      {has(facts) && (
        <dl className="mt-10 grid gap-x-8 gap-y-5 border-t border-site-border pt-8 sm:grid-cols-3">
          {facts.map((f, i) => (
            <Item key={f.id || f.label} section={section} item={f} index={i} count={facts.length} list="facts" horizontal>
              <dt className="text-[13px] text-site-muted"><Editable section={section} item={f} list="facts" field="label" placeholder="Label">{f.label}</Editable></dt>
              <dd className="mt-1 font-medium"><Editable section={section} item={f} list="facts" field="value" placeholder="Value">{f.value}</Editable></dd>
            </Item>
          ))}
        </dl>
      )}
      <AddItem section={section} list="facts" label="Add a fact" />
    </>
  );
}

export function About({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const heading = (
    <>
      <Eyebrow section={section}>{d.eyebrow}</Eyebrow>
      <Editable section={section} field="title" as="h2" placeholder="Heading" className="block site-heading text-[2rem] leading-[1.08] md:text-[2.75rem]">{d.title}</Editable>
      <Editable section={section} field="subtitle" as="p" multiline placeholder="Intro (optional)" className="block mt-4 text-lg text-site-muted">{d.subtitle}</Editable>
    </>
  );
  const prose = (cls) => <Prose text={d.content} section={section} field="content" placeholder="Your story. Leave a blank line between paragraphs." className={cls} />;

  if (v === 'centered') {
    return (
      <Section section={section} className="text-center">
        <Container narrow>
          {heading}
          {prose('mt-8 text-lg leading-relaxed md:text-xl')}
          <div className="text-left"><Facts section={section} /></div>
        </Container>
      </Section>
    );
  }

  if (v === 'image') {
    return (
      <Section section={section}>
        <Container className="grid items-start gap-12 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
          <Img src={d.image} pos={d.imagePos} alt={d.imageAlt} label="Portrait" bind={{ section }} className="aspect-[4/5] w-full rounded-site-lg" />
          <div>
            {heading}
            {prose('mt-8 text-[17px] leading-relaxed')}
            <Facts section={section} />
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
          {prose('text-[17px] leading-relaxed md:text-lg')}
          <Facts section={section} />
        </div>
      </Container>
    </Section>
  );
}
