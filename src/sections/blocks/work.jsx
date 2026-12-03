import { LuArrowUpRight, LuCheck } from 'react-icons/lu';
import { FaGithub } from 'react-icons/fa6';
import { Section, Container, Header, Img, Cover, ExtLink, Btn, EmptyHint, has, Editable } from '../kit';
import { SERVICE_ICONS } from '../icons';
import { cx } from '../../lib/utils';

function ProjectLinks({ p }) {
  if (!p.liveUrl && !p.repoUrl) return null;
  return (
    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14px] font-medium">
      {p.liveUrl && (
        <ExtLink to={p.liveUrl} className="inline-flex items-center gap-1 text-site-accent-text hover:underline underline-offset-4">
          View project <LuArrowUpRight aria-hidden="true" className="h-4 w-4" />
        </ExtLink>
      )}
      {p.repoUrl && (
        <ExtLink to={p.repoUrl} className="inline-flex items-center gap-1.5 text-site-muted hover:text-site-text">
          <FaGithub aria-hidden="true" className="h-4 w-4" /> Source
        </ExtLink>
      )}
    </div>
  );
}

function Meta({ p }) {
  const bits = [p.role, p.year].filter(Boolean);
  if (!bits.length) return null;
  return <p className="text-[13px] text-site-muted">{bits.join(' · ')}</p>;
}

function Tags({ tags }) {
  if (!has(tags)) return null;
  return (
    <ul className="mt-4 flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <li key={t} className="site-chip">{t}</li>
      ))}
    </ul>
  );
}

export function Projects({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const items = d.items || [];

  let body;
  if (!items.length) body = <EmptyHint>Add your first project in the panel.</EmptyHint>;
  else if (v === 'list') {
    body = (
      <ul className="divide-y divide-site-border border-y border-site-border">
        {items.map((p) => (
          <li key={p.id} className="grid gap-2 py-6 md:grid-cols-[1fr_2fr_auto] md:items-baseline md:gap-8">
            <div>
              <h3 className="site-heading text-xl leading-snug">{p.title}</h3>
              <Meta p={p} />
            </div>
            <p className="leading-relaxed text-site-muted">{p.description}</p>
            <ProjectLinks p={p} />
          </li>
        ))}
      </ul>
    );
  } else if (v === 'feature') {
    body = (
      <div className="space-y-16 md:space-y-24">
        {items.map((p, i) => (
          <article key={p.id} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div className={cx(i % 2 === 1 && 'md:order-2')}>
              <Img src={p.image} pos={p.imagePos} alt={p.imageAlt} className="aspect-[4/3] w-full rounded-site-lg" fallback={<Cover title={p.title} className="aspect-[4/3] w-full rounded-site-lg" />} />
            </div>
            <div>
              <Meta p={p} />
              <h3 className="site-heading mt-2 text-3xl leading-tight md:text-4xl">{p.title}</h3>
              {p.description && <p className="mt-4 text-[17px] leading-relaxed text-site-muted">{p.description}</p>}
              <Tags tags={p.tags} />
              <ProjectLinks p={p} />
            </div>
          </article>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
        {items.map((p) => (
          <article key={p.id} className="group">
            <div className="overflow-hidden rounded-site-lg">
              <Img src={p.image} pos={p.imagePos} alt={p.imageAlt} className="aspect-[16/11] w-full transition-transform duration-500 group-hover:scale-[1.02]" fallback={<Cover title={p.title} className="aspect-[16/11] w-full" />} />
            </div>
            <div className="mt-5">
              <Meta p={p} />
              <h3 className="site-heading mt-1 text-2xl leading-snug">{p.title}</h3>
              {p.description && <p className="mt-3 leading-relaxed text-site-muted">{p.description}</p>}
              <Tags tags={p.tags} />
              <ProjectLinks p={p} />
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {body}
      </Container>
    </Section>
  );
}

export function Services({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const items = d.items || [];
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a service in the panel.</EmptyHint>}
        {v === 'cards' && (
          <div className="grid gap-5 md:grid-cols-3">
            {items.map((s) => {
              const Icon = SERVICE_ICONS[s.icon]?.icon;
              return (
                <div key={s.id} className="site-card flex flex-col p-7">
                  {Icon && <Icon aria-hidden="true" className="mb-6 h-6 w-6 text-site-accent-text" />}
                  <h3 className="site-heading text-xl">{s.title}</h3>
                  {s.description && <p className="mt-3 flex-1 leading-relaxed text-site-muted">{s.description}</p>}
                  {s.price && <p className="mt-6 text-[15px] font-semibold">{s.price}</p>}
                </div>
              );
            })}
          </div>
        )}
        {v === 'list' && (
          <dl className="divide-y divide-site-border border-y border-site-border">
            {items.map((s) => (
              <div key={s.id} className="grid gap-2 py-6 md:grid-cols-[1fr_2fr_auto] md:gap-8">
                <dt className="site-heading text-xl">{s.title}</dt>
                <dd className="leading-relaxed text-site-muted">{s.description}</dd>
                <dd className="font-medium">{s.price}</dd>
              </div>
            ))}
          </dl>
        )}
        {(v === 'numbered' || !v) && (
          <ol className="grid gap-x-10 gap-y-12 md:grid-cols-3">
            {items.map((s, i) => (
              <li key={s.id} className="border-t border-site-text/80 pt-5">
                <span className="font-mono text-[13px] text-site-muted">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="site-heading mt-3 text-2xl">{s.title}</h3>
                {s.description && <p className="mt-3 leading-relaxed text-site-muted">{s.description}</p>}
                {s.price && <p className="mt-4 text-[15px] font-semibold">{s.price}</p>}
              </li>
            ))}
          </ol>
        )}
      </Container>
    </Section>
  );
}

export function Pricing({ section }) {
  const d = section.data;
  const items = d.items || [];
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        <div className={cx('grid items-stretch gap-6', items.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2 max-w-4xl')}>
          {items.map((p) => (
            <div key={p.id} className={cx('flex flex-col rounded-site-lg border p-8', p.highlighted ? 'border-site-accent bg-site-card ring-1 ring-site-accent' : 'border-site-border bg-site-card')}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold">{p.name}</h3>
                {p.highlighted && <span className="site-chip">Most popular</span>}
              </div>
              <p className="mt-5">
                <span className="site-heading text-4xl">{p.price}</span>
                {p.period && <span className="ml-2 text-site-muted">{p.period}</span>}
              </p>
              {p.description && <p className="mt-3 text-site-muted">{p.description}</p>}
              {has(p.features) && (
                <ul className="mt-6 flex-1 space-y-3 border-t border-site-border pt-6 text-[15px]">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-3">
                      <LuCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-site-accent-text" />
                      {f}
                    </li>
                  ))}
                </ul>
              )}
              <Btn label={p.ctaLabel} to={p.ctaHref} kind={p.highlighted ? 'primary' : 'secondary'} className="mt-8 w-full" />
            </div>
          ))}
        </div>
        {d.note && <Editable section={section} field="note" as="p" multiline className="block mt-6 text-[14px] text-site-muted">{d.note}</Editable>}
      </Container>
    </Section>
  );
}

export function Skills({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const items = (d.items || []).filter((s) => s.name);

  let body;
  if (!items.length) body = <EmptyHint>Add skills in the panel.</EmptyHint>;
  else if (v === 'bars') {
    body = (
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        {items.map((s) => (
          <div key={s.id || s.name}>
            <div className="mb-2 flex justify-between text-[15px]">
              <span className="font-medium">{s.name}</span>
              <span className="tabular-nums text-site-muted">{s.level ?? 0}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-site-border" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.level ?? 0} aria-label={s.name}>
              <div className="h-full rounded-full bg-site-accent" style={{ width: `${Math.max(0, Math.min(100, s.level ?? 0))}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  } else if (v === 'chips') {
    body = (
      <ul className="flex flex-wrap gap-2.5">
        {items.map((s) => (
          <li key={s.id || s.name} className="rounded-full border border-site-border px-4 py-2 text-[15px] font-medium">{s.name}</li>
        ))}
      </ul>
    );
  } else {
    const groups = items.reduce((acc, s) => {
      const g = s.group?.trim() || 'Skills';
      (acc[g] = acc[g] || []).push(s);
      return acc;
    }, {});
    body = (
      <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 md:grid-cols-3">
        {Object.entries(groups).map(([g, list]) => (
          <div key={g}>
            <h3 className="border-b border-site-border pb-3 text-[13px] font-semibold uppercase tracking-[0.1em] text-site-muted">{g}</h3>
            <ul className="mt-4 space-y-2.5 text-[16px]">
              {list.map((s) => (
                <li key={s.id || s.name}>{s.name}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {body}
      </Container>
    </Section>
  );
}
