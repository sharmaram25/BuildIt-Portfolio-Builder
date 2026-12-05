import { LuArrowUpRight, LuCheck } from 'react-icons/lu';
import { FaGithub } from 'react-icons/fa6';
import { Section, Container, Header, Img, Cover, ExtLink, Btn, EmptyHint, has, Editable, Item, AddItem, useSite } from '../kit';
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

function Meta({ p, section }) {
  const { mode, edit } = useSite();
  const editing = mode === 'edit' && edit?.selectedId === section.id;
  if (!p.role && !p.year && !editing) return null;
  if (!editing) return <p className="text-[13px] text-site-muted">{[p.role, p.year].filter(Boolean).join(' · ')}</p>;
  return (
    <p className="text-[13px] text-site-muted">
      <Editable section={section} item={p} field="role" placeholder="Your role" required>{p.role}</Editable>
      <span aria-hidden="true"> · </span>
      <Editable section={section} item={p} field="year" placeholder="Year" required>{p.year}</Editable>
    </p>
  );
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
  const T = (p, field, cls, opts = {}) => <Editable section={section} item={p} field={field} className={cls} {...opts}>{p[field]}</Editable>;
  const img = (p, cls) => <Img src={p.image} pos={p.imagePos} alt={p.imageAlt} bind={{ section, item: p }} className={cls} fallback={<Cover title={p.title} className={cls} />} />;

  let body;
  if (!items.length) body = <EmptyHint>Add your first project below or in the panel.</EmptyHint>;
  else if (v === 'list') {
    body = (
      <ul className="divide-y divide-site-border border-y border-site-border">
        {items.map((p, i) => (
          <Item as="li" key={p.id} section={section} item={p} index={i} count={items.length} className="grid gap-2 py-6 md:grid-cols-[1fr_2fr_auto] md:items-baseline md:gap-8">
            <div>
              {T(p, 'title', 'site-heading block text-xl leading-snug', { as: 'h3', required: true, placeholder: 'Project title' })}
              <Meta p={p} section={section} />
            </div>
            {T(p, 'description', 'block leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'What changed because of this work?' })}
            <ProjectLinks p={p} />
          </Item>
        ))}
      </ul>
    );
  } else if (v === 'feature') {
    body = (
      <div className="space-y-16 md:space-y-24">
        {items.map((p, i) => (
          <Item as="article" key={p.id} section={section} item={p} index={i} count={items.length} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div className={cx(i % 2 === 1 && 'md:order-2')}>{img(p, 'aspect-[4/3] w-full rounded-site-lg')}</div>
            <div>
              <Meta p={p} section={section} />
              {T(p, 'title', 'site-heading mt-2 block text-3xl leading-tight md:text-4xl', { as: 'h3', required: true, placeholder: 'Project title' })}
              {T(p, 'description', 'mt-4 block text-[17px] leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'What changed because of this work?' })}
              <Tags tags={p.tags} />
              <ProjectLinks p={p} />
            </div>
          </Item>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
        {items.map((p, i) => (
          <Item as="article" key={p.id} section={section} item={p} index={i} count={items.length} className="group" horizontal>
            <div className="overflow-hidden rounded-site-lg">{img(p, 'aspect-[16/11] w-full transition-transform duration-500 group-hover:scale-[1.02]')}</div>
            <div className="mt-5">
              <Meta p={p} section={section} />
              {T(p, 'title', 'site-heading mt-1 block text-2xl leading-snug', { as: 'h3', required: true, placeholder: 'Project title' })}
              {T(p, 'description', 'mt-3 block leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'What changed because of this work?' })}
              <Tags tags={p.tags} />
              <ProjectLinks p={p} />
            </div>
          </Item>
        ))}
      </div>
    );
  }

  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {body}
        <AddItem section={section} label="Add a project" />
      </Container>
    </Section>
  );
}

export function Services({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const items = d.items || [];
  const T = (s, field, cls, opts = {}) => <Editable section={section} item={s} field={field} className={cls} {...opts}>{s[field]}</Editable>;
  const common = (s, i) => ({ section, item: s, index: i, count: items.length });
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a service below or in the panel.</EmptyHint>}
        {v === 'cards' && (
          <div className="grid gap-5 md:grid-cols-3">
            {items.map((s, i) => {
              const Icon = SERVICE_ICONS[s.icon]?.icon;
              return (
                <Item key={s.id} {...common(s, i)} horizontal className="site-card flex flex-col p-7">
                  {Icon && <Icon aria-hidden="true" className="mb-6 h-6 w-6 text-site-accent-text" />}
                  {T(s, 'title', 'site-heading block text-xl', { as: 'h3', required: true, placeholder: 'Service name' })}
                  {T(s, 'description', 'mt-3 block flex-1 leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'What’s included' })}
                  {T(s, 'price', 'mt-6 block text-[15px] font-semibold', { as: 'p', placeholder: 'Price (optional)' })}
                </Item>
              );
            })}
          </div>
        )}
        {v === 'list' && (
          <dl className="divide-y divide-site-border border-y border-site-border">
            {items.map((s, i) => (
              <Item key={s.id} {...common(s, i)} className="grid gap-2 py-6 md:grid-cols-[1fr_2fr_auto] md:gap-8">
                <dt>{T(s, 'title', 'site-heading text-xl', { required: true, placeholder: 'Service name' })}</dt>
                <dd className="leading-relaxed text-site-muted">{T(s, 'description', '', { multiline: true, placeholder: 'What’s included' })}</dd>
                <dd className="font-medium">{T(s, 'price', '', { placeholder: 'Price' })}</dd>
              </Item>
            ))}
          </dl>
        )}
        {(v === 'numbered' || !v) && (
          <ol className="grid gap-x-10 gap-y-12 md:grid-cols-3">
            {items.map((s, i) => (
              <Item as="li" key={s.id} {...common(s, i)} horizontal className="border-t border-site-text/80 pt-5">
                <span className="font-mono text-[13px] text-site-muted">{String(i + 1).padStart(2, '0')}</span>
                {T(s, 'title', 'site-heading mt-3 block text-2xl', { as: 'h3', required: true, placeholder: 'Service name' })}
                {T(s, 'description', 'mt-3 block leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'What’s included' })}
                {T(s, 'price', 'mt-4 block text-[15px] font-semibold', { as: 'p', placeholder: 'Price (optional)' })}
              </Item>
            ))}
          </ol>
        )}
        <AddItem section={section} label="Add a service" />
      </Container>
    </Section>
  );
}

export function Pricing({ section }) {
  const d = section.data;
  const items = d.items || [];
  const T = (p, field, cls, opts = {}) => <Editable section={section} item={p} field={field} className={cls} {...opts}>{p[field]}</Editable>;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        <div className={cx('grid items-stretch gap-6', items.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2 max-w-4xl')}>
          {items.map((p, i) => (
            <Item key={p.id} section={section} item={p} index={i} count={items.length} horizontal className={cx('flex flex-col rounded-site-lg border p-8', p.highlighted ? 'border-site-accent bg-site-card ring-1 ring-site-accent' : 'border-site-border bg-site-card')}>
              <div className="flex items-center justify-between gap-3">
                {T(p, 'name', 'text-lg font-semibold', { as: 'h3', required: true, placeholder: 'Plan name' })}
                {p.highlighted && <span className="site-chip">Most popular</span>}
              </div>
              <p className="mt-5">
                {T(p, 'price', 'site-heading text-4xl', { required: true, placeholder: 'Price' })}
                {T(p, 'period', 'ml-2 text-site-muted', { placeholder: 'per project' })}
              </p>
              {T(p, 'description', 'mt-3 block text-site-muted', { as: 'p', multiline: true, placeholder: 'Who it’s for' })}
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
              <Btn label={p.ctaLabel} to={p.ctaHref} kind={p.highlighted ? 'primary' : 'secondary'} className="mt-8 w-full" section={section} item={p} field="ctaLabel" />
            </Item>
          ))}
        </div>
        <AddItem section={section} label="Add a plan" />
        <Editable section={section} field="note" as="p" multiline placeholder="Footnote, e.g. Prices exclude VAT" className="block mt-6 text-[14px] text-site-muted">{d.note}</Editable>
      </Container>
    </Section>
  );
}

export function Skills({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const { mode } = useSite();
  const all = d.items || [];
  const items = mode === 'edit' ? all : all.filter((s) => s.name);
  const name = (s, cls) => <Editable section={section} item={s} field="name" required placeholder="Skill" className={cls}>{s.name}</Editable>;
  const common = (s) => ({ section, item: s, index: all.indexOf(s), count: all.length });

  let body;
  if (!items.length) body = <EmptyHint>Add skills below or in the panel.</EmptyHint>;
  else if (v === 'bars') {
    body = (
      <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
        {items.map((s) => (
          <Item key={s.id || s.name} {...common(s)}>
            <div className="mb-2 flex justify-between text-[15px]">
              {name(s, 'font-medium')}
              <span className="tabular-nums text-site-muted">{s.level ?? 0}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-site-border" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.level ?? 0} aria-label={s.name}>
              <div className="h-full rounded-full bg-site-accent" style={{ width: `${Math.max(0, Math.min(100, s.level ?? 0))}%` }} />
            </div>
          </Item>
        ))}
      </div>
    );
  } else if (v === 'chips') {
    body = (
      <ul className="flex flex-wrap gap-2.5">
        {items.map((s) => (
          <Item as="li" key={s.id || s.name} {...common(s)} horizontal className="rounded-full border border-site-border px-4 py-2 text-[15px] font-medium">{name(s)}</Item>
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
                <Item as="li" key={s.id || s.name} {...common(s)}>{name(s)}</Item>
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
        <AddItem section={section} label="Add a skill" />
      </Container>
    </Section>
  );
}
