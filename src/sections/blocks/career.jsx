import { LuArrowUpRight } from 'react-icons/lu';
import { Section, Container, Header, Bullets, ExtLink, EmptyHint, Avatar, has } from '../kit';
import { cx } from '../../lib/utils';

const range = (a, b) => [a, b].filter(Boolean).join(' — ');

export function Experience({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const items = d.items || [];
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a position in the panel.</EmptyHint>}
        {v === 'table' ? (
          <div className="divide-y divide-site-border border-t border-site-border">
            {items.map((x) => (
              <article key={x.id} className="grid gap-3 py-8 md:grid-cols-[220px_1fr] md:gap-10">
                <div className="text-[14px] text-site-muted">
                  <p className="tabular-nums">{range(x.start, x.end)}</p>
                  {x.location && <p className="mt-1">{x.location}</p>}
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-snug">
                    {x.role}
                    {x.company && <span className="font-normal text-site-muted"> · {x.company}</span>}
                  </h3>
                  {x.description && <Bullets text={x.description} className="mt-3 leading-relaxed text-site-muted" />}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <ol className="relative ml-1 border-l border-site-border">
            {items.map((x) => (
              <li key={x.id} className="relative pb-12 pl-8 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[5px] top-2 h-[9px] w-[9px] rounded-full border-2 border-site-bg bg-site-accent" />
                <p className="text-[14px] tabular-nums text-site-muted">
                  {range(x.start, x.end)}
                  {x.location && <span> · {x.location}</span>}
                </p>
                <h3 className="mt-1.5 text-xl font-semibold leading-snug">{x.role}</h3>
                {x.company && <p className="text-[16px] text-site-accent-text">{x.company}</p>}
                {x.description && <Bullets text={x.description} className="mt-3 max-w-2xl leading-relaxed text-site-muted" />}
              </li>
            ))}
          </ol>
        )}
      </Container>
    </Section>
  );
}

export function Education({ section }) {
  const d = section.data;
  const items = d.items || [];
  const cards = section.style.variant === 'cards';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add an entry in the panel.</EmptyHint>}
        <div className={cx(cards ? 'grid gap-5 md:grid-cols-2' : 'divide-y divide-site-border border-y border-site-border')}>
          {items.map((e) => (
            <article key={e.id} className={cx(cards ? 'site-card p-7' : 'grid gap-2 py-6 md:grid-cols-[1fr_auto] md:gap-8')}>
              <div>
                <h3 className="text-lg font-semibold leading-snug">{e.degree}</h3>
                <p className="text-site-muted">{e.school}</p>
                {e.details && <p className="mt-2 text-[15px] leading-relaxed text-site-muted">{e.details}</p>}
              </div>
              <p className={cx('text-[14px] tabular-nums text-site-muted', cards && 'mt-4')}>{range(e.start, e.end)}</p>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}

export function Timeline({ section }) {
  const d = section.data;
  const items = d.items || [];
  const horizontal = section.style.variant === 'horizontal';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a milestone in the panel.</EmptyHint>}
        {horizontal ? (
          <ol className="grid gap-8 border-t border-site-border pt-8 sm:grid-cols-2 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
            {items.map((m) => (
              <li key={m.id} className="relative">
                <span aria-hidden="true" className="absolute -top-[37px] left-0 h-[9px] w-[9px] rounded-full bg-site-accent" />
                <p className="site-heading text-3xl text-site-accent-text">{m.date}</p>
                <h3 className="mt-3 font-semibold">{m.title}</h3>
                {m.description && <p className="mt-1.5 text-[15px] leading-relaxed text-site-muted">{m.description}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <ol className="space-y-0">
            {items.map((m) => (
              <li key={m.id} className="grid gap-2 border-t border-site-border py-6 md:grid-cols-[160px_1fr] md:gap-10">
                <p className="site-heading text-2xl text-site-accent-text">{m.date}</p>
                <div>
                  <h3 className="text-lg font-semibold">{m.title}</h3>
                  {m.description && <p className="mt-1 leading-relaxed text-site-muted">{m.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Container>
    </Section>
  );
}

export function Achievements({ section }) {
  const d = section.data;
  const items = d.items || [];
  const grid = section.style.variant === 'grid';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add an award or certificate in the panel.</EmptyHint>}
        <ul className={cx(grid ? 'grid gap-5 md:grid-cols-3' : 'divide-y divide-site-border border-y border-site-border')}>
          {items.map((a) => (
            <li key={a.id} className={cx(grid ? 'site-card p-6' : 'grid gap-1 py-5 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8')}>
              <div>
                <h3 className="font-semibold leading-snug">
                  {a.url ? (
                    <ExtLink to={a.url} className="inline-flex items-center gap-1 hover:text-site-accent-text">
                      {a.title} <LuArrowUpRight aria-hidden="true" className="h-4 w-4" />
                    </ExtLink>
                  ) : (
                    a.title
                  )}
                </h3>
                {a.issuer && <p className="text-[15px] text-site-muted">{a.issuer}</p>}
                {a.description && <p className="mt-2 text-[15px] leading-relaxed text-site-muted">{a.description}</p>}
              </div>
              {a.date && <p className={cx('text-[14px] tabular-nums text-site-muted', grid && 'mt-4')}>{a.date}</p>}
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

export function Team({ section }) {
  const d = section.data;
  const items = d.items || [];
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <article key={p.id}>
              {p.photo ? (
                <img src={p.photo} alt={`Portrait of ${p.name}`} className="aspect-square w-full rounded-site object-cover" style={p.photoPos ? { objectPosition: p.photoPos } : undefined} loading="lazy" />
              ) : (
                <Avatar name={p.name} className="aspect-square h-auto w-full rounded-site text-4xl" />
              )}
              <h3 className="mt-4 font-semibold">
                {p.url ? <ExtLink to={p.url} className="hover:text-site-accent-text">{p.name}</ExtLink> : p.name}
              </h3>
              {p.role && <p className="text-[15px] text-site-muted">{p.role}</p>}
              {p.bio && <p className="mt-2 text-[15px] leading-relaxed text-site-muted">{p.bio}</p>}
            </article>
          ))}
        </div>
        {!has(items) && <EmptyHint>Add people in the panel.</EmptyHint>}
      </Container>
    </Section>
  );
}
