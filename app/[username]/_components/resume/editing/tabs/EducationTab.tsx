'use client';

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
import { GraduationCapIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';
const isEducationValid = (item: any) =>
  !!item?.school &&
  !!item?.start &&
  !!item?.end &&
  !isReversedRange(item?.start, item?.end);

export function EducationTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: education,
    handleSave: saveEdu,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('education');

  const {
    view: eduView,
    setView: setEduView,
    current: currentEdu,
    setCurrent: setCurrentEdu,
  } = useTabEditor<any>({ isValid: isEducationValid, onCommit: saveEdu });

  const sortedEducation = useMemo(() => sortByDateDesc(education), [education]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Education"
      view={eduView}
      itemsLength={education.length}
      onAdd={() => {
        setCurrentEdu({
          school: '',
          degree: '',
          start: currentYear.toString(),
          end: 'Now',
          location: '',
          description: '',
        });
        setEduView('form');
      }}
      addButtonText="Add education"
      emptyState={{
        icon: GraduationCapIcon,
        buttonText: 'Add a school you attended',
      }}
      renderList={() => (
        <>
          {sortedEducation.map(
            (edu: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);

              return (
                <EditorListItem
                  key={edu.id || edu.school}
                  leftContent={
                    edu.start ? `${edu.start} — ${edu.end}` : edu.end
                  }
                  title={edu.degree}
                  subtitle={` at ${edu.school}`}
                  location={edu.location}
                  description={edu.description}
                  attachments={edu.attachments}
                  collaborators={edu.collaborators}
                  isHidden={edu.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(edu, prevItem)}
                  onMoveDown={() => handleMoveDown(edu, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(edu)}
                  onEdit={() => {
                    setCurrentEdu(edu);
                    setEduView('form');
                  }}
                  onDelete={() => setProjectToDelete(edu.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentEdu) return null;
        const fields = bindFields(currentEdu, setCurrentEdu);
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
                name="degree"
                label="Degree or certification"
                placeholder="Bachelor of Design"
              />
              <TextField
                fields={fields}
                name="school"
                label="School or institution*"
                placeholder="Emily Carr University"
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

            <CollaboratorsInput fields={fields} label="Classmates" />

            <DescriptionField fields={fields} />

            <AttachmentsInput fields={fields} />
          </>
        );
      }}
    />
  );
}
