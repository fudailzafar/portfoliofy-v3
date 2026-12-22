import { useMemo } from 'react';
import { useTabEditor } from '@/hooks/useTabEditor';
import { useResumeList } from '@/hooks/useResumeList';
import { ListTabLayout } from '@/components/composite/ListTabLayout';
import { EditorListItem } from '../shared/EditorListItem';
import {
  bindFields,
  TextField,
  YearField,
  AttachmentsInput,
} from '../shared/ItemFields';
import { ImagesIcon } from '@phosphor-icons/react/ssr';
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
      renderForm={() => {
        if (!current) return null;
        const fields = bindFields(current, setCurrent);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title"
                placeholder="Brand films, 2026"
              />
              <YearField fields={fields} years={years} includeOngoing />
            </div>

            <TextField
              fields={fields}
              name="link"
              label="Link"
              placeholder="https://example.com"
            />

            <AttachmentsInput fields={fields} mediaOnly />
          </>
        );
      }}
    />
  );
}
