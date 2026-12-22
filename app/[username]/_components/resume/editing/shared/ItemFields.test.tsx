import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  bindFields,
  TextField,
  YearField,
  YearRangeFields,
  DescriptionField,
} from './ItemFields';

const YEARS = [2026, 2025, 2024];
const NO_CHANGE = () => {};

describe('bindFields', () => {
  it('sets one field and keeps the rest of the item', () => {
    const setItem = vi.fn();
    const fields = bindFields({ title: 'Talk', year: '2024' }, setItem);

    fields.set('year', '2025');

    expect(setItem).toHaveBeenCalledWith({ title: 'Talk', year: '2025' });
  });

  it('does not change the item it was given', () => {
    const item = { title: 'Talk' };
    bindFields(item, NO_CHANGE).set('title', 'Other');

    expect(item).toEqual({ title: 'Talk' });
  });
});

describe('TextField', () => {
  it('shows the label, placeholder and current value on one input', () => {
    const html = renderToStaticMarkup(
      <TextField
        fields={bindFields({ issuer: 'Apple' }, NO_CHANGE)}
        name="issuer"
        label="Issuer*"
        placeholder="Who gave it"
      />,
    );

    expect(html).toContain('for="issuer"');
    expect(html).toContain('id="issuer"');
    expect(html).toContain('Issuer*');
    expect(html).toContain('value="Apple"');
    expect(html).toContain('placeholder="Who gave it"');
  });

  it('shows an empty input when the field is missing', () => {
    const html = renderToStaticMarkup(
      <TextField fields={bindFields({}, NO_CHANGE)} name="link" label="URL" />,
    );

    expect(html).toContain('value=""');
  });
});

describe('YearField', () => {
  it('shows the Year label', () => {
    const html = renderToStaticMarkup(
      <YearField
        fields={bindFields({ year: '2025' }, NO_CHANGE)}
        years={YEARS}
      />,
    );

    expect(html).toContain('Year*');
  });
});

describe('YearRangeFields', () => {
  const range = (start: string, end: string) =>
    renderToStaticMarkup(
      <YearRangeFields
        fields={bindFields({ start, end }, NO_CHANGE)}
        years={YEARS}
        startName="start"
        endName="end"
      />,
    );

  it('labels both ends', () => {
    const html = range('2024', '2025');

    expect(html).toContain('From*');
    expect(html).toContain('To*');
  });

  it('warns only when the end is before the start', () => {
    const warning = 'End year can&#x27;t be earlier than the start year.';

    expect(range('2025', '2024')).toContain(warning);
    expect(range('2025', '2025')).not.toContain(warning);
    expect(range('2024', 'Now')).not.toContain(warning);
  });

  it('outlines the end field red only when the range is reversed', () => {
    expect(range('2025', '2024')).toContain('border-red-500');
    expect(range('2024', '2025')).not.toContain('border-red-500');
  });
});

describe('DescriptionField', () => {
  it('keeps the spacing class the tab asks for', () => {
    const html = renderToStaticMarkup(
      <DescriptionField
        fields={bindFields({}, NO_CHANGE)}
        className="space-y-2 pt-2"
      />,
    );

    expect(html).toContain('class="space-y-2 pt-2"');
    expect(html).toContain('Description');
  });
});
