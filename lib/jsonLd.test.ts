import { describe, expect, it } from 'vitest';
import {
  buildPostBreadcrumbJsonLd,
  buildProfileJsonLd,
  personId,
  schemaImageUrl,
  serializeJsonLd,
} from './jsonLd';
import type { ResumeDataSchemaType } from './resume';

const resume = (overrides: Partial<ResumeDataSchemaType> = {}) =>
  ({
    header: {
      name: 'Ada Lovelace',
      shortAbout: 'Engineer',
      location: 'London, UK',
      skills: ['Maths', 'Engines'],
    },
    summary: '<p>Writes <b>notes</b>.</p>',
    workExperience: [
      {
        company: 'Analytical Co',
        link: 'https://analytical.example',
        location: 'London',
        title: 'Lead',
        start: '2024',
        end: 'Now',
        description: '',
        hidden: false,
      },
      {
        company: 'Old Job',
        location: 'London',
        title: 'Intern',
        start: '2020',
        end: '2021',
        description: '',
        hidden: false,
      },
      {
        company: 'Secret Co',
        location: 'London',
        title: 'Hidden role',
        start: '2023',
        end: '',
        description: '',
        hidden: true,
      },
    ],
    education: [
      { school: 'Uni', degree: 'BSc', start: '2016', end: '2020' },
      {
        school: 'Hidden School',
        degree: 'X',
        start: '2015',
        end: '2016',
        hidden: true,
      },
    ],
    contacts: [
      { platform: 'GitHub', link: 'https://github.com/ada', hidden: false },
      { platform: 'Email', link: 'mailto:ada@example.com', hidden: true },
    ],
    ...overrides,
  }) as unknown as ResumeDataSchemaType;

describe('serializeJsonLd', () => {
  it('cannot close the script tag', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(out).not.toContain('>');
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>');
  });

  it('escapes ampersands and line separators', () => {
    const out = serializeJsonLd({ a: 'x & y z' });
    expect(out).toContain('\\u0026');
    expect(out).toContain('\\u2028');
    expect(JSON.parse(out).a).toBe('x & y z');
  });
});

const work = (title: string, start: string, extra: object = {}) => ({
  company: `${title} Co`,
  location: 'London',
  title,
  start,
  end: 'Now',
  description: '',
  hidden: false,
  ...extra,
});
const jobTitle = (workExperience: object[]) =>
  (
    buildProfileJsonLd({
      resume: resume({ workExperience: workExperience as any }),
      url: 'https://example.com/ada',
    }).mainEntity as Record<string, any>
  ).jobTitle;

describe('job title', () => {
  it('is the current role that started last, whatever the list order', () => {
    expect(
      jobTitle([work('Founder', '2024'), work('Principal Engineer', '2026')]),
    ).toBe('Principal Engineer');
    expect(
      jobTitle([work('Principal Engineer', '2026'), work('Founder', '2024')]),
    ).toBe('Principal Engineer');
  });

  it('breaks a same-year tie by start month, as a number, name or abbreviation', () => {
    expect(
      jobTitle([
        work('A', '2025', { startMonth: '3' }),
        work('B', '2025', { startMonth: 'September' }),
        work('C', '2025', { startMonth: 'Jun' }),
      ]),
    ).toBe('B');
    expect(
      jobTitle([
        work('A', '2025', { startMonth: '10' }),
        work('B', '2025', { startMonth: '09' }),
      ]),
    ).toBe('A');
  });

  it('counts a missing month as earlier than any month of that year', () => {
    expect(
      jobTitle([work('A', '2025'), work('B', '2025', { startMonth: 'Jan' })]),
    ).toBe('B');
  });

  it('keeps the first listed on a full tie', () => {
    expect(jobTitle([work('A', '2025'), work('B', '2025')])).toBe('A');
  });

  it('ignores ended and hidden roles, however recent', () => {
    expect(
      jobTitle([
        work('Ended', '2026', { end: '2026' }),
        work('Hidden', '2026', { hidden: true }),
        work('Current', '2020'),
      ]),
    ).toBe('Current');
  });

  it('treats a blank end as current, and an unreadable year as oldest', () => {
    expect(jobTitle([work('A', 'soon', { end: '' }), work('B', '2019')])).toBe(
      'B',
    );
  });

  it('is left out when no role is current', () => {
    expect(jobTitle([work('Old', '2019', { end: '2020' })])).toBeUndefined();
  });
});

describe('schemaImageUrl', () => {
  it('asks Google photos for 512px instead of 96px', () => {
    expect(
      schemaImageUrl('https://lh3.googleusercontent.com/a/ACg8oc=s96-c'),
    ).toBe('https://lh3.googleusercontent.com/a/ACg8oc=s512-c');
    expect(schemaImageUrl('https://lh4.googleusercontent.com/a/x=s64')).toBe(
      'https://lh4.googleusercontent.com/a/x=s512-c',
    );
  });

  it('leaves every other URL alone', () => {
    for (const url of [
      'https://cdn.example.com/me.png',
      'https://lh3.googleusercontent.com/a/ACg8oc',
      'https://lh3.googleusercontent.com/a/x=s96-c?v=1',
      'https://evil.example/lh3.googleusercontent.com/a=s96-c',
    ]) {
      expect(schemaImageUrl(url)).toBe(url);
    }
    expect(schemaImageUrl(undefined)).toBeUndefined();
    expect(schemaImageUrl('')).toBe('');
  });

  it('is what the Person carries, while other images stay as given', () => {
    const ld = buildProfileJsonLd({
      resume: resume(),
      url: 'https://example.com/ada',
      image: 'https://lh3.googleusercontent.com/a/x=s96-c',
    });
    expect((ld.mainEntity as any).image).toBe(
      'https://lh3.googleusercontent.com/a/x=s512-c',
    );
  });
});

describe('plain text in the schema', () => {
  it('keeps paragraphs apart and decodes entities', () => {
    const ld = buildProfileJsonLd({
      resume: resume({ summary: '<p>I run SF.</p><p>Ranked R&amp;D.</p>' }),
      url: 'https://example.com/ada',
    });
    expect(ld.description).toBe('I run SF. Ranked R&D.');
  });
});

describe('buildProfileJsonLd', () => {
  const ld = buildProfileJsonLd({
    resume: resume(),
    url: 'https://example.com/ada',
    image: 'https://example.com/ada.png',
    dateCreated: new Date('2026-01-02T00:00:00Z'),
    dateModified: '2026-03-04T05:06:07Z',
  });
  const person = ld.mainEntity as Record<string, any>;

  it('wraps a Person in a ProfilePage', () => {
    expect(ld['@type']).toBe('ProfilePage');
    expect(ld.description).toBe('Writes notes.');
    expect(ld.dateCreated).toBe('2026-01-02T00:00:00.000Z');
    expect(ld.dateModified).toBe('2026-03-04T05:06:07.000Z');
    expect(person['@type']).toBe('Person');
    expect(person.homeLocation).toEqual({
      '@type': 'Place',
      name: 'London, UK',
    });
    expect(person.knowsAbout).toEqual(['Maths', 'Engines']);
  });

  it('lists only current, visible employers', () => {
    expect(person.worksFor).toEqual([
      {
        '@type': 'Organization',
        name: 'Analytical Co',
        url: 'https://analytical.example',
      },
    ]);
    expect(person.jobTitle).toBe('Lead');
  });

  it('leaves out hidden schools and contacts', () => {
    expect(person.alumniOf).toEqual([
      { '@type': 'EducationalOrganization', name: 'Uni' },
    ]);
    expect(person.sameAs).toEqual(['https://github.com/ada']);
    expect(person.email).toBeUndefined();
  });

  it("lists visible projects as the person's work", () => {
    const withProjects = buildProfileJsonLd({
      resume: resume({
        projects: [
          {
            title: 'Engine',
            year: '2025',
            link: 'https://engine.example',
            description: '<p>A <b>machine</b></p>',
            hidden: false,
            attachments: [
              { id: 'a', type: 'image', url: 'https://cdn/engine.png' },
            ],
          },
          { title: 'Hidden', year: '2024', hidden: true },
          { title: 'Still going', year: 'Ongoing', hidden: false },
        ] as any,
      }),
      url: 'https://example.com/ada',
    });
    expect(withProjects.hasPart).toEqual([
      {
        '@type': 'CreativeWork',
        name: 'Engine',
        creator: { '@id': 'https://example.com/ada#person' },
        dateCreated: '2025',
        description: 'A machine',
        url: 'https://engine.example',
        image: 'https://cdn/engine.png',
      },
      {
        '@type': 'CreativeWork',
        name: 'Still going',
        creator: { '@id': 'https://example.com/ada#person' },
      },
    ]);
    expect(ld.hasPart).toBeUndefined();
  });
});

describe('person id and post breadcrumbs', () => {
  it('names the person the same way on the profile and the post', () => {
    const ld = buildProfileJsonLd({
      resume: resume(),
      url: 'https://example.com/ada',
    });
    expect((ld.mainEntity as Record<string, unknown>)['@id']).toBe(
      personId('https://example.com/ada'),
    );
    expect(personId('https://example.com/ada')).toBe(
      'https://example.com/ada#person',
    );
  });

  it('leaves dateModified out when there is no valid date', () => {
    const ld = buildProfileJsonLd({
      resume: resume(),
      url: 'https://example.com/ada',
      dateModified: 'not a date',
    });
    expect(ld).not.toHaveProperty('dateModified');
  });

  it('lists the profile, then the post', () => {
    const crumbs = buildPostBreadcrumbJsonLd({
      authorName: 'Ada Lovelace',
      authorUrl: 'https://example.com/ada',
      postTitle: 'Notes',
      postUrl: 'https://example.com/ada/notes',
    });
    expect(crumbs['@type']).toBe('BreadcrumbList');
    expect(crumbs.itemListElement).toEqual([
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Ada Lovelace',
        item: 'https://example.com/ada',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Notes',
        item: 'https://example.com/ada/notes',
      },
    ]);
  });
});

describe('primaryImageOfPage', () => {
  const build = (design?: Partial<ResumeDataSchemaType['design']>) =>
    buildProfileJsonLd({
      resume: resume({ design: design as ResumeDataSchemaType['design'] }),
      url: 'https://example.com/ada',
      image: 'https://cdn.example.com/ada.jpg',
    }) as Record<string, any>;

  it('is the profile picture', () => {
    expect(build().primaryImageOfPage).toEqual({
      '@type': 'ImageObject',
      contentUrl: 'https://cdn.example.com/ada.jpg',
      url: 'https://cdn.example.com/ada.jpg',
    });
  });

  it('is left out when the profile hides the picture', () => {
    expect(
      build({ hideSocialFeatures: true }).primaryImageOfPage,
    ).toBeUndefined();
  });
});
