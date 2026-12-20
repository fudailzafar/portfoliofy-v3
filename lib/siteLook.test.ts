import { describe, expect, it } from 'vitest';

import { SITE_HOST } from './site';
import { getSiteLook } from './siteLook';

const design = { theme: 'klein', typography: 'serif' } as const;

describe('getSiteLook', () => {
  it.each(['jane.localhost:3000', 'jane.example.com'])(
    'uses the owner’s look on %s',
    (host) => {
      expect(getSiteLook(host, design)).toEqual({
        theme: 'klein',
        typography: 'serif',
      });
    },
  );

  it.each([SITE_HOST, `www.${SITE_HOST}`, 'localhost:3000'])(
    'ignores it on %s',
    (host) => {
      expect(getSiteLook(host, design)).toEqual({
        theme: null,
        typography: 'sans',
      });
    },
  );

  it('leaves the default theme to follow light and dark', () => {
    expect(
      getSiteLook('jane.example.com', { ...design, theme: 'default' }).theme,
    ).toBeNull();
  });
});
