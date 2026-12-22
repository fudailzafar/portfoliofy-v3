'use client';

import dynamic from 'next/dynamic';
import { FormInput } from '@/components/ui/form-input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CollaboratorsField } from '@/components/composite/CollaboratorsField';
import { SectionAttachments } from '@/components/composite/SectionAttachments';
import { isReversedRange } from '@/lib/validation/dates';

const RichTextEditor = dynamic(
  () =>
    import('@/components/composite/RichTextEditor').then(
      (mod) => mod.RichTextEditor,
    ),
  { ssr: false },
);

// The form fields every list tab (work, awards, projects, …) draws. A tab
// binds its draft once with `bindFields` and hands the result to these, so no
// tab spells out `setCurrent({ ...current, field: value })` per input.

export function bindFields<T extends Record<string, any>>(
  item: T,
  setItem: (next: T) => void,
) {
  return {
    item,
    set: (key: string, value: unknown) => setItem({ ...item, [key]: value }),
  };
}

export type Fields = ReturnType<typeof bindFields>;

export function TextField({
  fields,
  name,
  label,
  placeholder,
}: {
  fields: Fields;
  // Also the input's id, so it must be unique within the form.
  name: string;
  label: string;
  placeholder?: string;
}) {
  return (
    <FormInput
      id={name}
      label={label}
      value={fields.item[name] ?? ''}
      onChange={(e) => fields.set(name, e.target.value)}
      placeholder={placeholder}
    />
  );
}

function YearSelect({
  label,
  value,
  onChange,
  years,
  leadingOptions = [],
  placeholder = 'Year',
  invalid = false,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  years: number[];
  // Fixed choices listed before the years, e.g. "Now" or "Ongoing".
  leadingOptions?: string[];
  placeholder?: string;
  invalid?: boolean;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-xs text-content-secondary">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className={invalid ? 'border-red-500' : ''}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {[...leadingOptions, ...years].map((y) => (
            <SelectItem key={y} value={y.toString()}>
              {y}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

// One year, e.g. an award's or a project's. `name` is the field holding it.
export function YearField({
  fields,
  years,
  name = 'year',
  includeOngoing = false,
}: {
  fields: Fields;
  years: number[];
  name?: string;
  includeOngoing?: boolean;
}) {
  return (
    <YearSelect
      label="Year*"
      value={fields.item[name] || ''}
      onChange={(val) => fields.set(name, val)}
      years={years}
      leadingOptions={includeOngoing ? ['Ongoing'] : []}
    />
  );
}

// "From" and "To" years, flagging an end that falls before the start.
export function YearRangeFields({
  fields,
  years,
  startName,
  endName,
  placeholder,
}: {
  fields: Fields;
  years: number[];
  startName: string;
  endName: string;
  placeholder?: string;
}) {
  const start = fields.item[startName] || '';
  const end = fields.item[endName] || '';
  const reversed = isReversedRange(start, end);

  return (
    <div className="grid grid-cols-2 gap-6">
      <YearSelect
        label="From*"
        value={start}
        onChange={(val) => fields.set(startName, val)}
        years={years}
        placeholder={placeholder}
      />
      <YearSelect
        label="To*"
        value={end}
        onChange={(val) => fields.set(endName, val)}
        years={years}
        leadingOptions={['Now']}
        placeholder={placeholder}
        invalid={reversed}
        error={
          reversed
            ? "End year can't be earlier than the start year."
            : undefined
        }
      />
    </div>
  );
}

export function DescriptionField({
  fields,
  className = 'space-y-2',
}: {
  fields: Fields;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label className="text-xs text-content-secondary">Description</Label>
      <RichTextEditor
        content={fields.item.description || ''}
        onChange={(val) => fields.set('description', val)}
      />
    </div>
  );
}

export function CollaboratorsInput({
  fields,
  label = 'Collaborators',
}: {
  fields: Fields;
  label?: string;
}) {
  return (
    <CollaboratorsField
      label={label}
      value={fields.item.collaborators || []}
      onChange={(val) => fields.set('collaborators', val)}
    />
  );
}

export function AttachmentsInput({
  fields,
  mediaOnly,
}: {
  fields: Fields;
  mediaOnly?: boolean;
}) {
  return (
    <SectionAttachments
      mediaOnly={mediaOnly}
      attachments={fields.item.attachments || []}
      onChange={(val) => fields.set('attachments', val)}
    />
  );
}
