import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { PublicGallery } from './PublicGallery';

const photo = (id: string, extra = {}) => ({
  id,
  type: 'image' as const,
  url: `https://cdn.example/${id}.jpg`,
  width: 1200,
  height: 800,
  caption: '',
  hidden: false,
  isBlurred: false,
  ...extra,
});

describe('PublicGallery', () => {
  it('shows visible photos at their own size, captions standing in for alt text', () => {
    const html = renderToStaticMarkup(
      <PublicGallery
        photos={[
          photo('a', { caption: 'Harbour at dawn' }),
          photo('b', { alt: 'A red door', caption: 'Door' }),
          photo('c', { hidden: true }),
        ]}
      />,
    );
    expect(html).toContain('alt="Harbour at dawn"');
    expect(html).toContain('alt="A red door"');
    expect(html).toContain('width="1200"');
    expect(html).not.toContain('c.jpg');
  });

  it('deals photos into columns left to right, in the editor order', () => {
    const html = renderToStaticMarkup(
      <PublicGallery photos={['1', '2', '3', '4'].map((id) => photo(id))} />,
    );
    // Three columns on the server: 1 and 4 share the first, 2 the second.
    const columns = html.split('flex min-w-0 flex-1 flex-col').slice(1);
    expect(columns).toHaveLength(3);
    expect(columns[0]).toContain('1.jpg');
    expect(columns[0]).toContain('4.jpg');
    expect(columns[1]).toContain('2.jpg');
    expect(columns[2]).toContain('3.jpg');
  });
});
