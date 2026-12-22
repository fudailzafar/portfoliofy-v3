import { useMemo } from 'react';
import { useTabEditor } from '@/hooks/useTabEditor';
import { useResumeList } from '@/hooks/useResumeList';
import { ListTabLayout } from '@/components/composite/ListTabLayout';
import { EditorListItem } from '../shared/EditorListItem';
import {
  bindFields,
  TextField,
  YearField,
  DescriptionField,
  CollaboratorsInput,
  AttachmentsInput,
} from '../shared/ItemFields';
import { PaletteIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';
const isExhibitionValid = (item: any) => !!item?.title && !!item?.year;

export function ExhibitionsTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: exhibitions,
    handleSave: saveExhibition,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('exhibitions');

  const {
    view: exhibitionsView,
    setView: setExhibitionsView,
    current: currentExhibition,
    setCurrent: setCurrentExhibition,
  } = useTabEditor<any>({
    isValid: isExhibitionValid,
    onCommit: saveExhibition,
  });

  const sortedExhibitions = useMemo(
    () => sortByDateDesc(exhibitions),
    [exhibitions],
  );

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Exhibitions"
      view={exhibitionsView}
      itemsLength={exhibitions.length}
      onAdd={() => {
        setCurrentExhibition({
          title: '',
          year: currentYear.toString(),
          organization: '',
          link: '',
          location: '',
          description: '',
        });
        setExhibitionsView('form');
      }}
      addButtonText="Add exhibition"
      emptyState={{
        icon: PaletteIcon,
        buttonText: 'Add an exhibition you were in',
      }}
      renderList={() => (
        <>
          {sortedExhibitions.map(
            (exhibition: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);

              return (
                <EditorListItem
                  key={exhibition.id}
                  leftContent={exhibition.year}
                  title={exhibition.title}
                  subtitle={
                    exhibition.organization
                      ? ` at ${exhibition.organization}`
                      : undefined
                  }
                  link={exhibition.link}
                  location={exhibition.location}
                  description={exhibition.description}
                  attachments={exhibition.attachments}
                  collaborators={exhibition.collaborators}
                  isHidden={exhibition.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(exhibition, prevItem)}
                  onMoveDown={() => handleMoveDown(exhibition, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(exhibition)}
                  onEdit={() => {
                    setCurrentExhibition(exhibition);
                    setExhibitionsView('form');
                  }}
                  onDelete={() => setProjectToDelete(exhibition.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentExhibition) return null;
        const fields = bindFields(currentExhibition, setCurrentExhibition);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Exhibition title*"
                placeholder="My great show"
              />
              <YearField fields={fields} years={years} />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="organization"
                label="Organization"
                placeholder="The Vancouver Art Gallery"
              />
              <TextField
                fields={fields}
                name="location"
                label="Location"
                placeholder="City or country"
              />
            </div>

            <TextField
              fields={fields}
              name="link"
              label="URL"
              placeholder="https://example.com"
            />

            <CollaboratorsInput fields={fields} />

            <DescriptionField fields={fields} />

            <AttachmentsInput fields={fields} />
          </>
        );
      }}
    />
  );
}
