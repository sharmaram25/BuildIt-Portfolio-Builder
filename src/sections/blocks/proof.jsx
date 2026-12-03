import { Section, Container, Header, Avatar, ExtLink, EmptyHint } from '../kit';
import { cx } from '../../lib/utils';

function Person({ t }) {
  return (
    <figcaption className="mt-6 flex items-center gap-3">
      <Avatar src={t.avatar} pos={t.avatarPos} name={t.name} className="h-11 w-11 text-[14px]" />
      <div>
        <p className="font-semibold leading-tight">{t.name}</p>
        {t.role && <p className="text-[14px] text-site-muted">{t.role}</p>}
      </div>
    </figcaption>
  );
}

export function Testimonials({ section }) {
  const d = section.data;
  const items = (d.items || []).filter((t) => t.quote || t.name);
  const spotlight = section.style.variant === 'spotlight';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} align={spotlight ? 'center' : 'left'} />
        {!items.length && <EmptyHint>Add a quote in the panel.</EmptyHint>}
        {spotlight ? (
          <div className="mx-auto max-w-3xl space-y-16">
            {items.map((t) => (
              <figure key={t.id} className="text-center">
                <blockquote className="site-heading text-2xl leading-snug md:text-[2.1rem]">“{t.quote}”</blockquote>
                <div className="flex justify-center"><Person t={t} /></div>
              </figure>
            ))}
          </div>
        ) : (
          <div className={cx('grid gap-5', items.length > 1 && 'md:grid-cols-2', items.length > 2 && 'lg:grid-cols-3')}>
            {items.map((t) => (
              <figure key={t.id} className="site-card flex flex-col justify-between p-7">
                <blockquote className="text-[17px] leading-relaxed">“{t.quote}”</blockquote>
                <Person t={t} />
              </figure>
            ))}
          </div>
        )}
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
        {!items.length && <EmptyHint>Add a figure in the panel.</EmptyHint>}
        <dl className={cx('grid gap-6', items.length >= 4 ? 'grid-cols-2 md:grid-cols-4' : items.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
          {items.map((s, i) => (
            <div key={s.id || i} className={cx('flex flex-col-reverse', cards ? 'site-card p-7' : 'border-t border-site-border pt-5')}>
              <dt className="mt-3 text-[15px] text-site-muted">{s.label}</dt>
              <dd className="site-heading text-5xl leading-none tabular-nums md:text-6xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </Section>
  );
}

export function Logos({ section }) {
  const d = section.data;
  const items = d.items || [];
  const grid = section.style.variant === 'grid';
  return (
    <Section section={section}>
      <Container>
        {d.title && <p className={cx('mb-8 text-[14px] font-medium text-site-muted', !grid && 'text-center')}>{d.title}</p>}
        {!items.length && <EmptyHint>Add a logo in the panel.</EmptyHint>}
        <ul className={cx(grid ? 'grid grid-cols-2 gap-px overflow-hidden rounded-site border border-site-border bg-site-border md:grid-cols-4' : 'flex flex-wrap items-center justify-center gap-x-12 gap-y-6')}>
          {items.map((l) => {
            const mark = l.image ? (
              <img src={l.image} alt={l.name} className="h-8 w-auto max-w-[140px] object-contain opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0" loading="lazy" />
            ) : (
              <span className="site-heading text-xl text-site-muted md:text-2xl">{l.name}</span>
            );
            return (
              <li key={l.id} className={cx(grid && 'flex h-28 items-center justify-center bg-site-bg px-6')}>
                {l.url ? <ExtLink to={l.url}>{mark}</ExtLink> : mark}
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
