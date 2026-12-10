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
});
