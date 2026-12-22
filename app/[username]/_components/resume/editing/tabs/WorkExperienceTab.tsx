import { useMemo } from 'react';
import { useTabEditor } from '@/hooks/useTabEditor';
import { useResumeList } from '@/hooks/useResumeList';
import { isReversedRange } from '@/lib/validation/dates';
import { ListTabLayout } from '@/components/composite/ListTabLayout';
import { EditorListItem } from '../shared/EditorListItem';
import {
  bindFields,
  TextField,
  YearRangeFields,
  DescriptionField,
  CollaboratorsInput,
  AttachmentsInput,
} from '../shared/ItemFields';
import { BriefcaseIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';

const isWorkValid = (item: any) =>
  !!item?.company &&
  !!item?.start &&
  !!item?.end &&
  !isReversedRange(item?.start, item?.end);

export function WorkExperienceTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: work,
    handleSave: saveWork,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('workExperience');

  const {
    view: workView,
    setView: setWorkView,
    current: currentWork,
    setCurrent: setCurrentWork,
  } = useTabEditor<any>({ isValid: isWorkValid, onCommit: saveWork });

  const sortedWork = useMemo(() => sortByDateDesc(work), [work]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Work Experience"
      view={workView}
      itemsLength={work.length}
      onAdd={() => {
        setCurrentWork({
          company: '',
          title: '',
          startMonth: '',
          start: currentYear.toString(),
          endMonth: '',
          end: 'Now',
          location: '',
          link: '',
          contract: '',
          description: '',
        });
        setWorkView('form');
      }}
      addButtonText="Add workplace"
      emptyState={{
        icon: BriefcaseIcon,
        buttonText: "Add a job you've had",
      }}
      renderList={() => (
        <>
          {sortedWork.map((w: any, index: number, sortedArray: any[]) => {
            const { prevItem, nextItem, canMoveUp, canMoveDown } =
              getListAdjacency(sortedArray, index);
            return (
              <EditorListItem
                key={w.id || w.company}
                leftContent={`${w.start} — ${w.end}`}
                title={w.title}
                subtitle={` at ${w.company}`}
                link={w.link}
                location={w.location}
                description={w.description}
                attachments={w.attachments}
                collaborators={w.collaborators}
                isHidden={w.hidden}
                canMoveUp={canMoveUp}
                canMoveDown={canMoveDown}
                onMoveUp={() => handleMoveUp(w, prevItem)}
                onMoveDown={() => handleMoveDown(w, nextItem)}
                onToggleVisibility={() => handleToggleVisibility(w)}
                onEdit={() => {
                  setCurrentWork(w);
                  setWorkView('form');
                }}
                onDelete={() => setProjectToDelete(w.id)}
              />
            );
          })}
        </>
      )}
      renderForm={() => {
        if (!currentWork) return null;
        const fields = bindFields(currentWork, setCurrentWork);
        return (
          <>
            <YearRangeFields
              fields={fields}
              years={years}
              startName="start"
              endName="end"
            />

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title"
                placeholder="Architect, painter, etc"
              />
              <TextField
                fields={fields}
                name="company"
                label="Company*"
                placeholder="Acme inc."
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="location"
                label="Location"
                placeholder="Where was it"
              />
              <TextField
                fields={fields}
                name="link"
                label="URL"
                placeholder="https://example.com"
              />
            </div>

            <CollaboratorsInput fields={fields} label="Coworkers" />

            <DescriptionField fields={fields} className="space-y-2 pt-2" />

            <AttachmentsInput fields={fields} />
          </>
        );
      }}
    />
  );
}
