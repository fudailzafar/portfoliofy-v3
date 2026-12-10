import { useMemo } from 'react';
import { useTabEditor } from '@/hooks/useTabEditor';
import { useResumeList } from '@/hooks/useResumeList';
import { ListTabLayout } from '@/components/composite/ListTabLayout';
import { FormInput } from '@/components/ui/form-input';
import { EditorListItem } from '../shared/EditorListItem';
import { SectionAttachments } from '@/components/composite/SectionAttachments';
import { Label } from '@/components/ui/label';
import { ImagesIcon } from '@phosphor-icons/react/ssr';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';

// A strip is only worth showing with something in it; the title is optional.
const isStripValid = (item: any) =>
  !!item?.year && (item?.attachments?.length ?? 0) > 0;

export function ShowcaseTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: strips,
    handleSave,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('showcase');

  const { view, setView, current, setCurrent } = useTabEditor<any>({
    isValid: isStripValid,
    onCommit: handleSave,
  });

  const sortedStrips = useMemo(() => sortByDateDesc(strips), [strips]);

  return (
    <ListTabLayout
      title="Showcase"
      view={view}
      itemsLength={strips.length}
      onAdd={() => {
        setCurrent({
          title: '',
          year: new Date().getFullYear().toString(),
          link: '',
          attachments: [],
        });
        setView('form');
      }}
      addButtonText="Add strip"
      emptyState={{
        icon: ImagesIcon,
        buttonText: 'Add a strip of images or videos',
      }}
      renderList={() => (
        <>
          {sortedStrips.map((strip: any, index: number, sortedArray: any[]) => {
            const { prevItem, nextItem, canMoveUp, canMoveDown } =
              getListAdjacency(sortedArray, index);
            return (
              <EditorListItem
                key={strip.id}
                leftContent={strip.year}
                title={strip.title || 'Untitled strip'}
                link={strip.link}
                attachments={strip.attachments}
                isHidden={strip.hidden}
                canMoveUp={canMoveUp}
                canMoveDown={canMoveDown}
                onMoveUp={() => handleMoveUp(strip, prevItem)}
                onMoveDown={() => handleMoveDown(strip, nextItem)}
                onToggleVisibility={() => handleToggleVisibility(strip)}
                onEdit={() => {
                  setCurrent(strip);
                  setView('form');
                }}
                onDelete={() => setProjectToDelete(strip.id)}
              />
            );
          })}
        </>
      )}
      renderForm={() =>
        current ? (
          <>
            <div className="grid grid-cols-2 gap-6">
              <FormInput
                id="title"
                label="Title"
                value={current.title || ''}
                onChange={(e) =>
                  setCurrent({ ...current, title: e.target.value })
                }
                placeholder="Brand films, 2026"
              />
              <div className="space-y-2">
                <Label className="text-xs text-content-secondary">Year*</Label>
                <Select
                  value={current.year}
                  onValueChange={(val) => setCurrent({ ...current, year: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    {['Ongoing', ...years].map((y) => (
                      <SelectItem key={y} value={y.toString()}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <FormInput
              id="link"
              label="Link"
              value={current.link || ''}
              onChange={(e) => setCurrent({ ...current, link: e.target.value })}
              placeholder="https://example.com"
            />

            <SectionAttachments
              mediaOnly
              attachments={current.attachments || []}
              onChange={(val) => setCurrent({ ...current, attachments: val })}
            />
          </>
        ) : null
      }
    />
  );
}
