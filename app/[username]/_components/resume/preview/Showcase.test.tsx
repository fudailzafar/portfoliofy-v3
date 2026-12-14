import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: () => {} }),
  useParams: () => ({}),
  usePathname: () => '/',
}));
vi.mock('@/components/composite/AvatarStack', () => ({
  AvatarStack: () => null,
}));

import { Showcase } from './Showcase';

const media = (id: string) => ({
  id,
  type: 'image' as const,
  url: `https://cdn/${id}.jpg`,
  hidden: false,
  isBlurred: false,
});

describe('Showcase', () => {
  it('renders visible strips as 320px media', () => {
    const html = renderToStaticMarkup(
      <Showcase
        showcase={[
          {
            id: '1',
            title: 'Films',
            year: '2026',
            hidden: false,
            attachments: [media('a')],
          },
        ]}
      />,
    );
    expect(html).toContain('Films');
    expect(html).toContain('h-[320px]');
  });

  it('shows the link in place of a missing title', () => {
    const html = renderToStaticMarkup(
      <Showcase
        showcase={[
          {
            id: '1',
            title: '',
            year: '2026',
            link: 'https://www.example.com/reels',
            hidden: false,
            attachments: [media('a')],
          },
        ]}
      />,
    );
    expect(html).toContain('>example.com/reels<');
  });

  it('hides the section when no strip is visible and has media', () => {
    const html = renderToStaticMarkup(
      <Showcase
        showcase={[
          {
            id: '1',
            title: 'Empty',
            year: '2026',
            hidden: false,
            attachments: [],
          },
          {
            id: '2',
            title: 'Hidden',
            year: '2025',
            hidden: true,
            attachments: [media('b')],
          },
        ]}
      />,
    );
    expect(html).toBe('');
  });
});
