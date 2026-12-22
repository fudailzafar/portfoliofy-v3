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
import { HandHeartIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';

const isVolunteeringValid = (item: any) =>
  !!item?.organization &&
  !!item?.startYear &&
  !!item?.endYear &&
  !isReversedRange(item?.startYear, item?.endYear);

export function VolunteeringTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: volunteering,
    handleSave: saveVolunteering,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('volunteering');

  const {
    view: volunteeringView,
    setView: setVolunteeringView,
    current: currentVolunteering,
    setCurrent: setCurrentVolunteering,
  } = useTabEditor<any>({
    isValid: isVolunteeringValid,
    onCommit: saveVolunteering,
  });

  const sortedVolunteering = useMemo(
    () => sortByDateDesc(volunteering),
    [volunteering],
  );

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Volunteering"
      view={volunteeringView}
      itemsLength={volunteering.length}
      onAdd={() => {
        setCurrentVolunteering({
          role: '',
          organization: '',
          startYear: currentYear.toString(),
          endYear: 'Now',
          location: '',
          link: '',
        });
        setVolunteeringView('form');
      }}
      addButtonText="Add volunteering"
      emptyState={{
        icon: HandHeartIcon,
        buttonText: 'Add volunteering',
      }}
      renderList={() => (
        <>
          {sortedVolunteering.map(
            (v: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);

              return (
                <EditorListItem
                  key={v.id}
                  leftContent={`${v.startYear} — ${v.endYear}`}
                  title={v.role}
                  subtitle={` at ${v.organization}`}
                  link={v.link}
                  location={v.location}
                  description={v.description}
                  attachments={v.attachments}
                  collaborators={v.collaborators}
                  isHidden={v.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(v, prevItem)}
                  onMoveDown={() => handleMoveDown(v, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(v)}
                  onEdit={() => {
                    setCurrentVolunteering(v);
                    setVolunteeringView('form');
                  }}
                  onDelete={() => setProjectToDelete(v.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentVolunteering) return null;
        const fields = bindFields(currentVolunteering, setCurrentVolunteering);
        return (
          <>
            <YearRangeFields
              fields={fields}
              years={years}
              startName="startYear"
              endName="endYear"
              placeholder="Select year"
            />

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="role"
                label="Role"
                placeholder="Volunteer"
              />
              <TextField
                fields={fields}
                name="organization"
                label="Organization*"
                placeholder="Acme inc."
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="location"
                label="Location"
                placeholder="City or country"
              />
              <TextField
                fields={fields}
                name="link"
                label="URL"
                placeholder="https://example.com"
              />
            </div>

            <DescriptionField fields={fields} />

            <CollaboratorsInput fields={fields} />

            <AttachmentsInput fields={fields} />
          </>
        );
      }}
    />
  );
}
