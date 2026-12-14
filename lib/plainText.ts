// Plain text from the editor's HTML, shared by the meta description, llms.txt
// and the JSON-LD, so all three read the same.

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
};

// Where a block ends, the text on either side is separate words. Inline tags
// (<b>, <a>, <em>) sit inside a word or sentence and add nothing.
const BLOCK_TAG =
  /<\/?(?:p|div|br|hr|li|ul|ol|h[1-6]|blockquote|pre|tr|section|article)\b[^>]*>?/gi;

const decodeEntity = (match: string, body: string): string => {
  if (body[0] === '#') {
    const code =
      body[1] === 'x' || body[1] === 'X'
        ? parseInt(body.slice(2), 16)
        : parseInt(body.slice(1), 10);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff
      ? String.fromCodePoint(code)
      : match;
  }
  return ENTITIES[body.toLowerCase()] ?? match;
};

/**
 * One line of text from HTML. Paragraphs, lists and line breaks become spaces,
 * so "<p>Done.</p><p>Next</p>" reads "Done. Next", not "Done.Next". Entities
 * are decoded in one pass, after the tags are gone, because Next escapes the
 * text again: "R&amp;D" would otherwise show in results.
 */
export function plainText(html?: string | null): string {
  if (!html) return '';
  return html
    .replace(BLOCK_TAG, ' ')
    .replace(/<[^>]*>?/g, '')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, decodeEntity)
    .replace(/\s+/g, ' ')
    .trim();
}

// A full stop after one of these doesn't end a sentence. A lone letter is not
// on the list: "...a program in C." ends a sentence far more often than
// "J. Smith" starts a name.
const NOT_A_SENTENCE_END =
  /^(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|prof|sr|jr|st|inc|ltd|co|no|approx)\.$/i;

/**
 * Text kept to `max` characters. Cut after the last full sentence that fits,
 * however short; if none ends within `max`, at a word, with "…".
 */
export function clipAtSentence(text: string, max: number): string {
  if (text.length <= max) return text;
  let end = 0;
  for (const m of text.slice(0, max).matchAll(/[.!?…]+[)"'”’\]]*/g)) {
    const stop = m.index + m[0].length;
    // A sentence ends before whitespace, or at the end of the text: not in
    // "3.5" or "node.js".
    if (stop < text.length && !/\s/.test(text[stop])) continue;
    const word = text.slice(0, m.index + 1).match(/(\S+)$/)?.[1] ?? '';
    if (NOT_A_SENTENCE_END.test(word.replace(/^[("'“‘[]+/, ''))) continue;
    end = stop;
  }
  if (end > 0) return text.slice(0, end).trim();

  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  // A space in the first half is a long unbroken run; cut inside it instead.
  const atWord = lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut;
  return `${atWord.replace(/[\s,;:.–—-]+$/, '')}…`;
}
