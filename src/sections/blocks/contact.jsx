import { LuMail, LuPhone, LuMapPin, LuPlus } from 'react-icons/lu';
import { Section, Container, Header, Btn, ExtLink, EmptyHint, useSite, Editable, Item, AddItem } from '../kit';
import { SOCIAL_PLATFORMS } from '../icons';
import { mapEmbed } from '../../lib/media';
import { cx } from '../../lib/utils';

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-medium">{label}</span>
      {children}
    </label>
  );
}

function ContactForm({ d }) {
  const { mode } = useSite();
  const endpoint = d.formAction?.trim();
  // Without an endpoint, fall back to a mailto: form (subject/body are understood by mail apps).
  const mailto = !endpoint && d.email ? `mailto:${d.email}` : '';
  if (!endpoint && !mailto) {
    return mode === 'edit' ? <EmptyHint>Add an email address or a form endpoint to enable the form.</EmptyHint> : null;
  }
  return (
    <form
      action={endpoint || mailto}
      method={endpoint ? 'POST' : 'GET'}
      {...(!endpoint ? { encType: 'text/plain' } : {})}
      className="site-card space-y-4 p-6 md:p-8"
    >
      {endpoint ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><input name="name" required autoComplete="name" className="site-input" /></Field>
            <Field label="Email"><input name="email" type="email" required autoComplete="email" className="site-input" /></Field>
          </div>
          <Field label="Message"><textarea name="message" required rows={5} className="site-input resize-y" /></Field>
          <input type="hidden" name="_subject" value="New message from your portfolio" />
          {/* Spam trap: invisible to people, filled in by bots (Formspree and others discard these) */}
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} />
        </>
      ) : (
        <>
          <Field label="Subject"><input name="subject" required className="site-input" placeholder="What’s this about?" /></Field>
          <Field label="Message"><textarea name="body" required rows={5} className="site-input resize-y" /></Field>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {!endpoint && <p className="text-[13px] text-site-muted">Opens your email app</p>}
        <button type="submit" className="site-btn site-btn-primary ml-auto">{d.submitLabel || 'Send message'}</button>
      </div>
    </form>
  );
}

function Details({ d, section, center }) {
  const { mode, edit } = useSite();
  const editing = mode === 'edit' && edit?.selectedId === section.id;
  const rows = [
    (d.email || editing) && { key: 'email', icon: LuMail, label: 'Email', text: d.email, to: `mailto:${d.email}` },
    (d.phone || editing) && { key: 'phone', icon: LuPhone, label: 'Phone', text: d.phone, to: `tel:${(d.phone || '').replace(/[^\d+]/g, '')}` },
    (d.location || editing) && { key: 'location', icon: LuMapPin, label: 'Location', text: d.location },
  ].filter(Boolean);
  if (!rows.length) return null;
  return (
    <dl className={cx('space-y-5', center && 'mx-auto inline-block text-left')}>
      {rows.map(({ key, icon: Icon, label, text, to }) => (
        <div key={label} className="flex items-start gap-4">
          <Icon aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-site-accent-text" />
          <div>
            <dt className="text-[13px] text-site-muted">{label}</dt>
            <dd className="text-lg font-medium">{mode === 'edit' ? <Editable section={section} field={key} required placeholder={label}>{text}</Editable> : to ? <a href={to} className="hover:underline underline-offset-4">{text}</a> : text}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

export function Contact({ section }) {
  const d = section.data;
  if (section.style.variant === 'centered') {
    return (
      <Section section={section}>
        <Container narrow className="text-center">
          <Header data={d} section={section} align="center" />
          {d.email && (
            <a href={`mailto:${d.email}`} className="site-heading break-all text-3xl text-site-accent-text underline decoration-1 underline-offset-[6px] hover:decoration-2 md:text-5xl">
              <Editable section={section} field="email" required placeholder="you@example.com">{d.email}</Editable>
            </a>
          )}
          {(d.phone || d.location) && (
            <p className="mt-6 text-site-muted">{[d.phone, d.location].filter(Boolean).join(' · ')}</p>
          )}
          {d.formEnabled && <div className="mt-12 text-left"><ContactForm d={d} /></div>}
        </Container>
      </Section>
    );
  }
  return (
    <Section section={section}>
      <Container className={cx('grid gap-12', d.formEnabled && 'md:grid-cols-[0.9fr_1.1fr] md:gap-16')}>
        <div>
          <Header data={d} section={section} className="!mb-10" />
          <Details d={d} section={section} />
        </div>
        {d.formEnabled && <ContactForm d={d} />}
      </Container>
    </Section>
  );
}

export function SocialLinks({ section }) {
  const d = section.data;
  const { mode } = useSite();
  const items = (d.items || []).filter((l) => l.url || mode === 'edit');
  const iconsOnly = section.style.variant === 'icons';
  return (
    <Section section={section}>
      <Container className={cx(iconsOnly && 'text-center')}>
        <Editable section={section} field="title" as="h2" placeholder="Heading, e.g. Elsewhere" className="site-heading mb-8 block text-2xl md:text-3xl">{d.title}</Editable>
        {!items.length && <EmptyHint>Add profile links in the panel.</EmptyHint>}
        <ul className={cx(iconsOnly ? 'flex flex-wrap justify-center gap-3' : 'grid gap-px overflow-hidden rounded-site border border-site-border bg-site-border sm:grid-cols-2 md:grid-cols-3')}>
          {items.map((l, i) => {
            const p = SOCIAL_PLATFORMS[l.platform] || SOCIAL_PLATFORMS.other;
            const Icon = p.icon;
            const text = l.label || p.label;
            const missing = !l.url;
            return (
              <Item as="li" key={l.id} section={section} item={l} index={i} count={items.length} horizontal className={cx(!iconsOnly && 'bg-site-bg')}>
                <ExtLink
                  to={l.url}
                  className={cx(
                    iconsOnly
                      ? 'inline-flex h-12 w-12 items-center justify-center rounded-full border border-site-border transition-colors hover:bg-site-card'
                      : 'flex items-center gap-3 px-5 py-4 transition-colors hover:bg-site-card',
                    missing && 'opacity-50'
                  )}
                >
                  <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                  {iconsOnly ? <span className="sr-only">{text}</span> : <span className="font-medium">{text}{missing && ' (add a URL)'}</span>}
                  {!iconsOnly && !missing && <span aria-hidden="true" className="ml-auto text-site-muted">↗</span>}
                </ExtLink>
              </Item>
            );
          })}
        </ul>
        <AddItem section={section} label="Add a link" />
      </Container>
    </Section>
  );
}

export function Newsletter({ section }) {
  const d = section.data;
  const endpoint = d.formAction?.trim();
  const card = section.style.variant === 'card';
  const form = endpoint ? (
    <form action={endpoint} method="POST" target="_blank" className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
      <label className="sr-only" htmlFor={`nl-${section.id}`}>Email address</label>
      <input id={`nl-${section.id}`} type="email" name="email" required placeholder="you@example.com" autoComplete="email" className="site-input flex-1" />
      <button type="submit" className="site-btn site-btn-primary">{d.buttonLabel || 'Subscribe'}</button>
    </form>
  ) : (
    <Btn label={d.buttonLabel || 'Subscribe'} to={d.email ? `mailto:${d.email}?subject=Subscribe` : '#'} />
  );
  return (
    <Section section={section}>
      <Container>
        <div className={cx('flex flex-col gap-8 md:flex-row md:items-center md:justify-between', card && 'site-card p-8 md:p-12')}>
          <div className="max-w-xl">
            <Editable section={section} field="title" as="h2" placeholder="Heading" className="block site-heading text-3xl leading-tight md:text-4xl">{d.title}</Editable>
            <Editable section={section} field="subtitle" as="p" multiline placeholder="What subscribers get" className="block mt-3 text-[17px] leading-relaxed text-site-muted">{d.subtitle}</Editable>
          </div>
          <div className="md:w-[420px]">
            {form}
            <Editable section={section} field="note" as="p" multiline placeholder="Small print (optional)" className="block mt-3 text-[13px] text-site-muted">{d.note}</Editable>
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function MapLocation({ section }) {
  const d = section.data;
  const { mode } = useSite();
  const src = mapEmbed(d.address, d.zoom);
  const map = src ? (
    <iframe
      src={src}
      title={`Map of ${d.address}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className={cx('h-full min-h-[320px] w-full rounded-site border border-site-border', mode === 'edit' && 'pointer-events-none')}
    />
  ) : (
    <EmptyHint>Add an address in the panel.</EmptyHint>
  );
  if (section.style.variant === 'wide') {
    return (
      <Section section={section}>
        <Container>
          {d.title && <Editable section={section} field="title" as="h2" className="block site-heading mb-3 text-3xl md:text-4xl">{d.title}</Editable>}
          {d.note && <Editable section={section} field="note" as="p" multiline className="block mb-8 max-w-2xl text-site-muted">{d.note}</Editable>}
          <div className="h-[420px]">{map}</div>
        </Container>
      </Section>
    );
  }
  return (
    <Section section={section}>
      <Container className="grid gap-10 md:grid-cols-[0.8fr_1.2fr]">
        <div>
          {d.title && <Editable section={section} field="title" as="h2" className="block site-heading text-3xl md:text-4xl">{d.title}</Editable>}
          {d.address && <p className="mt-5 flex items-start gap-3 text-lg font-medium"><LuMapPin aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-site-accent-text" />{d.address}</p>}
          {d.note && <Editable section={section} field="note" as="p" multiline className="block mt-4 leading-relaxed text-site-muted">{d.note}</Editable>}
          {d.address && (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(d.address)}`} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-[15px] font-medium text-site-accent-text hover:underline underline-offset-4">
              Open in Google Maps ↗
            </a>
          )}
        </div>
        <div className="h-[360px]">{map}</div>
      </Container>
    </Section>
  );
}

export function CallToAction({ section }) {
  const d = section.data;
  const split = section.style.variant === 'split';
  return (
    <Section section={section}>
      <Container className={cx(split ? 'flex flex-col gap-8 md:flex-row md:items-end md:justify-between' : 'text-center')}>
        <div className={cx(!split && 'mx-auto max-w-3xl')}>
          <Editable section={section} field="title" as="h2" required multiline placeholder="Heading" className="block site-heading text-4xl leading-[1.05] md:text-6xl">{d.title}</Editable>
          <Editable section={section} field="subtitle" as="p" multiline placeholder="Supporting text (optional)" className="block mt-5 text-lg text-site-muted">{d.subtitle}</Editable>
        </div>
        <div className={cx('flex flex-wrap gap-3', !split && 'mt-10 justify-center')}>
          <Btn label={d.primaryLabel} to={d.primaryHref} section={section} field="primaryLabel" />
          <Btn label={d.secondaryLabel} to={d.secondaryHref} kind="secondary" section={section} field="secondaryLabel" />
        </div>
      </Container>
    </Section>
  );
}

export function FAQ({ section }) {
  const d = section.data;
  const { mode } = useSite();
  const editing = mode === 'edit';
  const Q = (q, cls, as) => <Editable section={section} item={q} field="question" as={as} required placeholder="Question?" className={cls}>{q.question}</Editable>;
  const A = (q, cls, as = 'p') => <Editable section={section} item={q} field="answer" as={as} multiline required placeholder="Answer" className={cls}>{q.answer}</Editable>;
  const items = d.items || [];
  const columns = section.style.variant === 'columns';
  return (
    <Section section={section}>
      <Container className={cx(!columns && 'grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16')}>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add a question in the panel.</EmptyHint>}
        {columns ? (
          <dl className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {items.map((q, i) => (
              <Item key={q.id} section={section} item={q} index={i} count={items.length}>
                <dt className="text-lg font-semibold">{Q(q)}</dt>
                <dd className="mt-2 leading-relaxed text-site-muted">{A(q, '', 'span')}</dd>
              </Item>
            ))}
          </dl>
        ) : (
          <div className="divide-y divide-site-border border-y border-site-border">
            {items.map((q, i) =>
              editing ? (
                <Item key={q.id} section={section} item={q} index={i} count={items.length} className="group">
                  <div className="flex items-center justify-between gap-6 py-5 text-left text-lg font-medium">
                    {Q(q, 'flex-1')}
                    <LuPlus aria-hidden="true" className="h-5 w-5 shrink-0 rotate-45 text-site-muted" />
                  </div>
                  {A(q, '-mt-1 block pb-6 pr-10 leading-relaxed text-site-muted')}
                </Item>
              ) : (
                <details key={q.id} className="group" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {q.question}
                    <LuPlus aria-hidden="true" className="h-5 w-5 shrink-0 text-site-muted transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="-mt-1 pb-6 pr-10 leading-relaxed text-site-muted">{q.answer}</p>
                </details>
              )
            )}
          </div>
        )}
        <AddItem section={section} label="Add a question" className={columns ? '' : 'md:col-start-2'} />
      </Container>
    </Section>
  );
}

export function Divider({ section }) {
  const v = section.style.variant;
  return (
    <Section section={section} flush className="py-6">
      <Container>
        {v === 'dots' ? (
          <div aria-hidden="true" className="flex justify-center gap-2 text-site-muted">
            <span>·</span><span>·</span><span>·</span>
          </div>
        ) : (
          <hr className={cx('border-0 border-t border-site-border', v === 'short' && 'mx-auto w-16 border-site-text/40')} />
        )}
      </Container>
    </Section>
  );
}

export function Spacer({ section }) {
  const h = { sm: 'h-8', md: 'h-16', lg: 'h-28', xl: 'h-44' }[section.data.size] || 'h-16';
  return <Section section={section} flush className={h}><span className="sr-only"> </span></Section>;
}

