import { describe, expect, it } from 'vitest';
import { clipAtSentence, plainText } from './plainText';

describe('plainText', () => {
  it('puts a space between paragraphs, so sentences do not fuse', () => {
    expect(plainText('<p>I run SF.</p><p>Ranked it.</p>')).toBe(
      'I run SF. Ranked it.',
    );
  });

  it('treats list items, breaks and headings as separate', () => {
    expect(plainText('<ul><li>One</li><li>Two</li></ul><h2>Three</h2>')).toBe(
      'One Two Three',
    );
    expect(plainText('a<br>b<br/>c')).toBe('a b c');
  });

  it('adds nothing for inline tags', () => {
    expect(
      plainText('<p>Writes <b>notes</b>, and <a href="x">more</a>.</p>'),
    ).toBe('Writes notes, and more.');
    expect(plainText('<p>un<b>believ</b>able</p>')).toBe('unbelievable');
  });

  it('decodes named, decimal and hex entities', () => {
    expect(
      plainText('R&amp;D &lt;3 &quot;labs&quot; &#8377;30 &#x2014; ok'),
    ).toBe('R&D <3 "labs" ₹30 — ok');
  });

  it('decodes once, so an escaped entity stays literal', () => {
    expect(plainText('&amp;lt;b&amp;gt;')).toBe('&lt;b&gt;');
  });

  it('leaves unknown entities and bad numbers alone', () => {
    expect(plainText('a &bogus; b &#99999999999; c')).toBe(
      'a &bogus; b &#99999999999; c',
    );
  });

  it('collapses whitespace and survives empty and unfinished input', () => {
    expect(plainText('  a \n\n  b\t c ')).toBe('a b c');
    expect(plainText('')).toBe('');
    expect(plainText(undefined)).toBe('');
    expect(plainText('<p>')).toBe('');
    expect(plainText('text <b')).toBe('text');
  });
});

describe('clipAtSentence', () => {
  const sentence = (n: number) => `${'x'.repeat(n - 1)}.`;

  it('keeps text that already fits', () => {
    expect(clipAtSentence('Short one.', 155)).toBe('Short one.');
    const exact = 'a'.repeat(155);
    expect(clipAtSentence(exact, 155)).toBe(exact);
  });

  it('cuts after the last full sentence that fits, with no ellipsis', () => {
    const text = `${sentence(100)} ${sentence(40)} ${sentence(60)}`;
    expect(clipAtSentence(text, 155)).toBe(`${sentence(100)} ${sentence(40)}`);
  });

  it('can use all of max when a sentence ends exactly there', () => {
    const text = `${sentence(155)} More text here.`;
    expect(clipAtSentence(text, 155)).toBe(sentence(155));
  });

  it('counts ! and ? and a closing quote or bracket', () => {
    const text = `${'a'.repeat(90)}?” ${'b'.repeat(100)}`;
    expect(clipAtSentence(text, 155)).toBe(`${'a'.repeat(90)}?”`);
  });

  it('uses a short sentence when it is the only one that fits', () => {
    const text = `Hi. ${'word '.repeat(60)}`;
    expect(clipAtSentence(text, 155)).toBe('Hi.');
  });

  it('falls back to a word when there is no sentence end at all', () => {
    const out = clipAtSentence('word '.repeat(60), 155);
    expect(out.length).toBeLessThanOrEqual(155);
    expect(out.endsWith('word…')).toBe(true);
  });

  it('ends a sentence after a single capital letter, like "in C."', () => {
    const first = 'I wrote my first Hello World program in C.';
    const text = `${first} After that, ${'word '.repeat(40)}`;
    expect(clipAtSentence(text, 155)).toBe(first);
  });

  it('does not end a sentence at an abbreviation, decimal or domain', () => {
    const lead = 'a'.repeat(90);
    for (const stop of ['e.g.', 'Dr.', 'Inc.']) {
      const out = clipAtSentence(`${lead} ${stop} ${'b'.repeat(100)}`, 155);
      expect(out.endsWith('…')).toBe(true);
    }
    const decimal = clipAtSentence(`${lead} v3.5 ${'b'.repeat(100)}`, 155);
    expect(decimal.endsWith('…')).toBe(true);
    const domain = clipAtSentence(`${lead} node.js${'b'.repeat(100)}`, 155);
    expect(domain.endsWith('…')).toBe(true);
  });

  it('never goes over max', () => {
    for (const max of [60, 155, 300]) {
      const text = 'Sentence number one is here. '.repeat(40);
      expect(clipAtSentence(text, max).length).toBeLessThanOrEqual(max);
    }
  });
});
