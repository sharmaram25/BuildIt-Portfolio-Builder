import { LuArrowUpRight } from 'react-icons/lu';
import { Section, Container, Header, Img, Cover, Prose, ExtLink, EmptyHint, useSite, Editable, Item, AddItem } from '../kit';
import { parseVideo } from '../../lib/media';
import { cx } from '../../lib/utils';

/** On the canvas entries aren't links, so their text can be clicked and edited. */
function EntryLink({ p, editing, className, children }) {
  return editing ? <div className={className}>{children}</div> : <ExtLink to={p.url} className={className}>{children}</ExtLink>;
}

export function Writing({ section }) {
  const d = section.data;
  const { mode } = useSite();
  const editing = mode === 'edit';
  const T = (p, field, cls, opts = {}) => <Editable section={section} item={p} field={field} className={cls} {...opts}>{p[field]}</Editable>;
  const items = d.items || [];
  const cards = section.style.variant === 'cards';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add an article or talk in the panel.</EmptyHint>}
        {cards ? (
          <div className="grid gap-x-6 gap-y-10 md:grid-cols-3">
            {items.map((p, i) => (
              <Item as="article" key={p.id} section={section} item={p} index={i} count={items.length} horizontal className="group">
                <EntryLink editing={editing} p={p} className="block">
                  <div className="overflow-hidden rounded-site">
                    <Img src={p.image} pos={p.imagePos} alt="" bind={{ section, item: p }} className="aspect-[3/2] w-full transition-transform duration-500 group-hover:scale-[1.02]" fallback={<Cover title={p.title} className="aspect-[3/2] w-full" />} />
                  </div>
                  <p className="mt-4 text-[13px] text-site-muted">{editing ? <>{T(p, 'tag', '', { placeholder: 'Type', required: true })} · {T(p, 'date', '', { placeholder: 'Date', required: true })}</> : [p.tag, p.date].filter(Boolean).join(' · ')}</p>
                  {T(p, 'title', 'site-heading mt-1 block text-xl leading-snug group-hover:text-site-accent-text', { as: 'h3', required: true, placeholder: 'Title' })}
                  {T(p, 'excerpt', 'mt-2 block text-[15px] leading-relaxed text-site-muted', { as: 'p', multiline: true, placeholder: 'Summary (optional)' })}
                </EntryLink>
              </Item>
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-site-border border-y border-site-border">
            {items.map((p, i) => (
              <Item as="li" key={p.id} section={section} item={p} index={i} count={items.length}>
                <EntryLink editing={editing} p={p} className="group grid gap-2 py-6 md:grid-cols-[140px_1fr_auto] md:items-baseline md:gap-8">
                  {T(p, 'date', 'text-[14px] tabular-nums text-site-muted', { placeholder: 'Date' })}
                  <span>
                    {T(p, 'title', 'site-heading block text-xl leading-snug group-hover:text-site-accent-text', { required: true, placeholder: 'Title' })}
                    {T(p, 'excerpt', 'mt-1.5 block leading-relaxed text-site-muted', { multiline: true, placeholder: 'Summary (optional)' })}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[14px] text-site-muted">
                    {T(p, 'tag', '', { placeholder: 'Type' })}
                    {p.url && <LuArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />}
                  </span>
                </EntryLink>
              </Item>
            ))}
          </ul>
        )}
        <AddItem section={section} label="Add an entry" />
      </Container>
    </Section>
  );
}

export function Gallery({ section }) {
  const d = section.data;
  const items = d.items || [];
  const cols = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 md:grid-cols-3', 4: 'sm:grid-cols-2 md:grid-cols-4' }[d.columns] || 'sm:grid-cols-2 md:grid-cols-3';
  const masonryCols = { 2: 'sm:columns-2', 3: 'sm:columns-2 md:columns-3', 4: 'sm:columns-2 md:columns-4' }[d.columns] || 'sm:columns-2 md:columns-3';
  const masonry = section.style.variant === 'masonry';
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        {!items.length && <EmptyHint>Add images in the panel.</EmptyHint>}
        <div className={cx(masonry ? cx('gap-4 [&>*]:mb-4', masonryCols) : cx('grid gap-4', cols))}>
          {items.map((g, i) => (
            <Item as="figure" key={g.id || i} section={section} item={g} index={i} count={items.length} horizontal className={cx(masonry && 'break-inside-avoid')}>
              <Img src={g.image} pos={g.imagePos} alt={g.alt} label={`Image ${i + 1}`} bind={{ section, item: g }} className={cx('w-full rounded-site', masonry ? (g.image ? 'h-auto' : 'aspect-[4/5]') : 'aspect-[4/3]')} />
              <Editable section={section} item={g} field="caption" as="figcaption" placeholder="Caption (optional)" className="mt-2 block text-[14px] text-site-muted">{g.caption}</Editable>
            </Item>
          ))}
        </div>
        <AddItem section={section} label="Add an image" />
      </Container>
    </Section>
  );
}

function VideoEmbed({ url, title }) {
  const { mode } = useSite();
  const v = parseVideo(url);
  if (!v || v.kind === 'unknown') {
    return mode === 'edit' ? (
      <div className="flex aspect-video items-center justify-center rounded-site border border-dashed border-site-border bg-site-card px-6 text-center text-[14px] text-site-muted">
        {v ? 'This link isn’t a supported video. Use YouTube, Vimeo, Loom or an .mp4 link.' : 'Paste a YouTube, Vimeo or Loom link in the panel.'}
      </div>
    ) : null;
  }
  if (v.kind === 'video') return <video src={v.src} controls preload="metadata" className="aspect-video w-full rounded-site bg-black" />;
  return (
    <div className="aspect-video overflow-hidden rounded-site bg-black">
      <iframe
        src={v.src}
        title={title || `${v.provider} video`}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        className={cx('h-full w-full', mode === 'edit' && 'pointer-events-none')}
      />
    </div>
  );
}

export function Video({ section }) {
  const d = section.data;
  const items = d.items || [];
  const grid = section.style.variant === 'grid' && items.length > 1;
  return (
    <Section section={section}>
      <Container>
        <Header data={d} section={section} />
        <div className={cx(grid ? 'grid gap-8 md:grid-cols-2' : 'space-y-14')}>
          {items.map((v, i) => (
            <Item as="figure" key={v.id} section={section} item={v} index={i} count={items.length}>
              <VideoEmbed url={v.url} title={v.title} />
              <figcaption className="mt-4">
                <Editable section={section} item={v} field="title" as="p" placeholder="Title (optional)" className="block font-semibold">{v.title}</Editable>
                <Editable section={section} item={v} field="description" as="p" multiline placeholder="Description (optional)" className="mt-1 block text-[15px] leading-relaxed text-site-muted">{v.description}</Editable>
              </figcaption>
            </Item>
          ))}
        </div>
        <AddItem section={section} label="Add a video" />
      </Container>
    </Section>
  );
}

export function ImageBlock({ section }) {
  const d = section.data;
  const v = section.style.variant;
  const img = <Img src={d.image} pos={d.imagePos} alt={d.alt} bind={{ section }} className={cx('w-full', v === 'full' ? 'max-h-[85vh]' : 'rounded-site-lg', !d.image && 'aspect-[16/9]')} />;
  const caption = <Editable section={section} field="caption" as="figcaption" placeholder="Caption (optional)" className={cx('mt-3 block text-[14px] text-site-muted', v === 'full' && 'px-6 md:px-10')}>{d.caption}</Editable>;
  if (v === 'full') {
    return (
      <Section section={section}>
        <figure>{img}{caption}</figure>
      </Section>
    );
  }
  return (
    <Section section={section}>
      <Container narrow={v === 'contained'}>
        <figure>{img}{caption}</figure>
      </Container>
    </Section>
  );
}

export function TextBlock({ section }) {
  const d = section.data;
  const large = section.style.variant === 'large';
  return (
    <Section section={section}>
      <Container narrow={!large}>
        <Editable section={section} field="title" as="h2" placeholder="Heading (optional)" className={cx('site-heading mb-6 block leading-[1.1]', large ? 'text-4xl md:text-5xl' : 'text-3xl')}>{d.title}</Editable>
        <Prose text={d.content} section={section} field="content" className={cx('leading-relaxed', large ? 'site-heading max-w-4xl text-2xl !leading-snug md:text-[2.2rem]' : 'text-[17px] md:text-lg')} />
      </Container>
    </Section>
  );
}
