import { Section, Container, Header, Avatar, ExtLink, EmptyHint, Editable, Item, AddItem, useSite, useImageBind } from '../kit';
import { cx } from '../../lib/utils';

function Person({ t, section }) {
  return (
    <figcaption className="mt-6 flex items-center gap-3">
      <Avatar src={t.avatar} pos={t.avatarPos} name={t.name} bind={{ section, item: t, field: 'avatar' }} className="h-11 w-11 text-[14px]" />
      <div className="text-left">
        <Editable section={section} item={t} field="name" as="p" required placeholder="Name" className="block font-semibold leading-tight">{t.name}</Editable>
        <Editable section={section} item={t} field="role" as="p" placeholder="Role & company" className="block text-[14px] text-site-muted">{t.role}</Editable>
      </div>
    </figcaption>
  );
}

function Quote({ t, section, className }) {
  const { mode } = useSite();
  if (mode !== 'edit') return <blockquote className={className}>“{t.quote}”</blockquote>;
  return (
    <blockquote className={className}>
      “<Editable section={section} item={t} field="quote" multiline required placeholder="What they said about working with you">{t.quote}</Editable>”
    </blockquote>
  );
}

export function Testimonials({ section }) {
  const d = section.data;
  const { mode } = useSite();
  const all = d.items || [];
  const items = mode === 'edit' ? all : all.filter((t) => t.quote || t.name);
  const spotlight = section.style.variant === 'spotlight';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} align={spotlight ? 'center' : 'left'} />
        {!items.length && <EmptyHint>Add a quote below or in the panel.</EmptyHint>}
        {spotlight ? (
          <div className="mx-auto max-w-3xl space-y-16">
            {items.map((t, i) => (
              <Item as="figure" key={t.id} section={section} item={t} index={i} count={items.length} className="text-center">
                <Quote t={t} section={section} className="site-heading text-2xl leading-snug md:text-[2.1rem]" />
                <div className="flex justify-center"><Person t={t} section={section} /></div>
              </Item>
            ))}
          </div>
        ) : (
          <div className={cx('grid gap-5', items.length > 1 && 'md:grid-cols-2', items.length > 2 && 'lg:grid-cols-3')}>
            {items.map((t, i) => (
              <Item as="figure" key={t.id} section={section} item={t} index={i} count={items.length} horizontal className="site-card flex flex-col justify-between p-7">
                <Quote t={t} section={section} className="text-[17px] leading-relaxed" />
                <Person t={t} section={section} />
              </Item>
            ))}
          </div>
        )}
        <AddItem section={section} label="Add a quote" />
      </Container>
    </Section>
  );
}

export function Stats({ section }) {
  const d = section.data;
  const items = d.items || [];
  const cards = section.style.variant === 'cards';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a figure below or in the panel.</EmptyHint>}
        <dl className={cx('grid gap-6', items.length >= 4 ? 'grid-cols-2 md:grid-cols-4' : items.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
          {items.map((s, i) => (
            <Item key={s.id || i} section={section} item={s} index={i} count={items.length} horizontal className={cx('flex flex-col-reverse', cards ? 'site-card p-7' : 'border-t border-site-border pt-5')}>
              <dt className="mt-3 text-[15px] text-site-muted"><Editable section={section} item={s} field="label" required placeholder="What it measures">{s.label}</Editable></dt>
              <dd className="site-heading text-5xl leading-none tabular-nums md:text-6xl"><Editable section={section} item={s} field="value" required placeholder="40%">{s.value}</Editable></dd>
            </Item>
          ))}
        </dl>
        <AddItem section={section} label="Add a figure" />
      </Container>
    </Section>
  );
}

function LogoMark({ l, section }) {
  const pick = useImageBind({ section, item: l });
  return l.image ? (
    <img {...pick} src={l.image} alt={l.name} className="h-8 w-auto max-w-[140px] object-contain opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0" loading="lazy" />
  ) : (
    <Editable section={section} item={l} field="name" required placeholder="Company" className="site-heading text-xl text-site-muted md:text-2xl">{l.name}</Editable>
  );
}

export function Logos({ section }) {
  const d = section.data;
  const items = d.items || [];
  const grid = section.style.variant === 'grid';
  const { mode } = useSite();
  return (
    <Section section={section}>
      <Container>
        <Editable section={section} field="title" as="p" placeholder="Label, e.g. Trusted by" className={cx('mb-8 block text-[14px] font-medium text-site-muted', !grid && 'text-center')}>{d.title}</Editable>
        {!items.length && <EmptyHint>Add a logo below or in the panel.</EmptyHint>}
        <ul className={cx(grid ? 'grid grid-cols-2 gap-px overflow-hidden rounded-site border border-site-border bg-site-border md:grid-cols-4' : 'flex flex-wrap items-center justify-center gap-x-12 gap-y-6')}>
          {items.map((l, i) => {
            const mark = <LogoMark l={l} section={section} />;
            return (
              <Item as="li" key={l.id} section={section} item={l} index={i} count={items.length} horizontal className={cx(grid && 'flex h-28 items-center justify-center bg-site-bg px-6')}>
                {l.url && mode !== 'edit' ? <ExtLink to={l.url}>{mark}</ExtLink> : mark}
              </Item>
            );
          })}
        </ul>
        <AddItem section={section} label="Add a logo" />
      </Container>
    </Section>
  );
}
