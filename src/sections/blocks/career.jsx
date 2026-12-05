import { LuArrowUpRight } from 'react-icons/lu';
import { Section, Container, Header, Bullets, ExtLink, EmptyHint, Avatar, has, Editable, Item, AddItem, useSite } from '../kit';
import { cx } from '../../lib/utils';

const range = (a, b) => [a, b].filter(Boolean).join(' — ');

/** "Start — End" that becomes two editable halves on the canvas. */
function Dates({ section, item, startKey = 'start', endKey = 'end', className }) {
  const { mode, edit } = useSite();
  const editing = mode === 'edit' && edit?.selectedId === section.id;
  if (!editing) {
    const text = range(item[startKey], item[endKey]);
    return text ? <span className={className}>{text}</span> : null;
  }
  return (
    <span className={className}>
      <Editable section={section} item={item} field={startKey} required placeholder="Start">{item[startKey]}</Editable>
      <span aria-hidden="true"> — </span>
      <Editable section={section} item={item} field={endKey} required placeholder="End">{item[endKey]}</Editable>
    </span>
  );
}

export function Experience({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const items = d.items || [];
  const T = (x, field, cls, opts = {}) => <Editable section={section} item={x} field={field} className={cls} {...opts}>{x[field]}</Editable>;
  const bullets = (x, cls) => <Bullets text={x.description} section={section} item={x} field="description" className={cls} />;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a position below or in the panel.</EmptyHint>}
        {v === 'table' ? (
          <div className="divide-y divide-site-border border-t border-site-border">
            {items.map((x, i) => (
              <Item as="article" key={x.id} section={section} item={x} index={i} count={items.length} className="grid gap-3 py-8 md:grid-cols-[220px_1fr] md:gap-10">
                <div className="text-[14px] text-site-muted">
                  <p className="tabular-nums"><Dates section={section} item={x} /></p>
                  {T(x, 'location', 'mt-1 block', { as: 'p', placeholder: 'Location' })}
                </div>
                <div>
                  <h3 className="text-xl font-semibold leading-snug">
                    {T(x, 'role', '', { required: true, placeholder: 'Role' })}
                    {(x.company || section.id) && <span className="font-normal text-site-muted">{x.company ? ' · ' : ''}{T(x, 'company', '', { placeholder: ' · Company' })}</span>}
                  </h3>
                  {bullets(x, 'mt-3 leading-relaxed text-site-muted')}
                </div>
              </Item>
            ))}
          </div>
        ) : (
          <ol className="relative ml-1 border-l border-site-border">
            {items.map((x, i) => (
              <Item as="li" key={x.id} section={section} item={x} index={i} count={items.length} className="relative pb-12 pl-8 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[5px] top-2 h-[9px] w-[9px] rounded-full border-2 border-site-bg bg-site-accent" />
                <p className="text-[14px] tabular-nums text-site-muted">
                  <Dates section={section} item={x} />
                  {x.location && <span> · </span>}
                  {T(x, 'location', '', { placeholder: ' · Location' })}
                </p>
                {T(x, 'role', 'mt-1.5 block text-xl font-semibold leading-snug', { as: 'h3', required: true, placeholder: 'Role' })}
                {T(x, 'company', 'block text-[16px] text-site-accent-text', { as: 'p', placeholder: 'Company' })}
                {bullets(x, 'mt-3 max-w-2xl leading-relaxed text-site-muted')}
              </Item>
            ))}
          </ol>
        )}
        <AddItem section={section} label="Add a position" />
      </Container>
    </Section>
  );
}

export function Education({ section }) {
  const d = section.data;
  const items = d.items || [];
  const cards = section.style.variant === 'cards';
  const T = (e, field, cls, opts = {}) => <Editable section={section} item={e} field={field} className={cls} {...opts}>{e[field]}</Editable>;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add an entry below or in the panel.</EmptyHint>}
        <div className={cx(cards ? 'grid gap-5 md:grid-cols-2' : 'divide-y divide-site-border border-y border-site-border')}>
          {items.map((e, i) => (
            <Item as="article" key={e.id} section={section} item={e} index={i} count={items.length} horizontal={cards} className={cx(cards ? 'site-card p-7' : 'grid gap-2 py-6 md:grid-cols-[1fr_auto] md:gap-8')}>
              <div>
                {T(e, 'degree', 'block text-lg font-semibold leading-snug', { as: 'h3', required: true, placeholder: 'Degree or course' })}
                {T(e, 'school', 'block text-site-muted', { as: 'p', placeholder: 'School' })}
                {T(e, 'details', 'mt-2 block text-[15px] leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'Honours, thesis, GPA… (optional)' })}
              </div>
              <p className={cx('text-[14px] tabular-nums text-site-muted', cards && 'mt-4')}><Dates section={section} item={e} /></p>
            </Item>
          ))}
        </div>
        <AddItem section={section} label="Add an entry" />
      </Container>
    </Section>
  );
}

export function Timeline({ section }) {
  const d = section.data;
  const items = d.items || [];
  const horizontal = section.style.variant === 'horizontal';
  const T = (m, field, cls, opts = {}) => <Editable section={section} item={m} field={field} className={cls} {...opts}>{m[field]}</Editable>;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a milestone below or in the panel.</EmptyHint>}
        {horizontal ? (
          <ol className="grid gap-8 border-t border-site-border pt-8 sm:grid-cols-2 md:auto-cols-fr md:grid-flow-col md:grid-cols-none">
            {items.map((m, i) => (
              <Item as="li" key={m.id} section={section} item={m} index={i} count={items.length} horizontal className="relative">
                <span aria-hidden="true" className="absolute -top-[37px] left-0 h-[9px] w-[9px] rounded-full bg-site-accent" />
                {T(m, 'date', 'site-heading block text-3xl text-site-accent-text', { as: 'p', required: true, placeholder: 'Date' })}
                {T(m, 'title', 'mt-3 block font-semibold', { as: 'h3', required: true, placeholder: 'Milestone' })}
                {T(m, 'description', 'mt-1.5 block text-[15px] leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'Details (optional)' })}
              </Item>
            ))}
          </ol>
        ) : (
          <ol className="space-y-0">
            {items.map((m, i) => (
              <Item as="li" key={m.id} section={section} item={m} index={i} count={items.length} className="grid gap-2 border-t border-site-border py-6 md:grid-cols-[160px_1fr] md:gap-10">
                {T(m, 'date', 'site-heading block text-2xl text-site-accent-text', { as: 'p', required: true, placeholder: 'Date' })}
                <div>
                  {T(m, 'title', 'block text-lg font-semibold', { as: 'h3', required: true, placeholder: 'Milestone' })}
                  {T(m, 'description', 'mt-1 block leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'Details (optional)' })}
                </div>
              </Item>
            ))}
          </ol>
        )}
        <AddItem section={section} label="Add a milestone" />
      </Container>
    </Section>
  );
}

export function Achievements({ section }) {
  const d = section.data;
  const items = d.items || [];
  const grid = section.style.variant === 'grid';
  const { mode } = useSite();
  const T = (a, field, cls, opts = {}) => <Editable section={section} item={a} field={field} className={cls} {...opts}>{a[field]}</Editable>;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add an award or certificate below or in the panel.</EmptyHint>}
        <ul className={cx(grid ? 'grid gap-5 md:grid-cols-3' : 'divide-y divide-site-border border-y border-site-border')}>
          {items.map((a, i) => (
            <Item as="li" key={a.id} section={section} item={a} index={i} count={items.length} horizontal={grid} className={cx(grid ? 'site-card p-6' : 'grid gap-1 py-5 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8')}>
              <div>
                <h3 className="font-semibold leading-snug">
                  {a.url && mode !== 'edit' ? (
                    <ExtLink to={a.url} className="inline-flex items-center gap-1 hover:text-site-accent-text">
                      {a.title} <LuArrowUpRight aria-hidden="true" className="h-4 w-4" />
                    </ExtLink>
                  ) : (
                    T(a, 'title', '', { required: true, placeholder: 'Award or certificate' })
                  )}
                </h3>
                {T(a, 'issuer', 'block text-[15px] text-site-muted', { as: 'p', placeholder: 'Issued by' })}
                {T(a, 'description', 'mt-2 block text-[15px] leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'Details (optional)' })}
              </div>
              {T(a, 'date', cx('block text-[14px] tabular-nums text-site-muted', grid && 'mt-4'), { as: 'p', placeholder: 'Date' })}
            </Item>
          ))}
        </ul>
        <AddItem section={section} label="Add an entry" />
      </Container>
    </Section>
  );
}

export function Team({ section }) {
  const d = section.data;
  const items = d.items || [];
  const { mode } = useSite();
  const T = (p, field, cls, opts = {}) => <Editable section={section} item={p} field={field} className={cls} {...opts}>{p[field]}</Editable>;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p, i) => (
            <Item as="article" key={p.id} section={section} item={p} index={i} count={items.length} horizontal>
              <Avatar src={p.photo} pos={p.photoPos} name={p.name} alt={p.name ? `Portrait of ${p.name}` : ''} bind={{ section, item: p, field: 'photo' }} className="aspect-square h-auto w-full !rounded-site text-4xl" />
              <h3 className="mt-4 font-semibold">
                {p.url && mode !== 'edit' ? <ExtLink to={p.url} className="hover:text-site-accent-text">{p.name}</ExtLink> : T(p, 'name', '', { required: true, placeholder: 'Name' })}
              </h3>
              {T(p, 'role', 'block text-[15px] text-site-muted', { as: 'p', placeholder: 'Role' })}
              {T(p, 'bio', 'mt-2 block text-[15px] leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'Short bio (optional)' })}
            </Item>
          ))}
        </div>
        {!has(items) && <EmptyHint>Add people below or in the panel.</EmptyHint>}
        <AddItem section={section} label="Add a person" />
      </Container>
    </Section>
  );
}
