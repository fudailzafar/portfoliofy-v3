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
import { MedalIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';

const isAwardValid = (item: any) =>
  !!item?.title && !!item?.year && !!item?.issuer;

export function AwardsTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: awards,
    handleSave: saveAward,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('awards');

  const {
    view: awardsView,
    setView: setAwardsView,
    current: currentAward,
    setCurrent: setCurrentAward,
  } = useTabEditor<any>({ isValid: isAwardValid, onCommit: saveAward });

  const sortedAwards = useMemo(() => sortByDateDesc(awards), [awards]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Awards"
      view={awardsView}
      itemsLength={awards.length}
      onAdd={() => {
        setCurrentAward({
          title: '',
          issuer: '',
          year: currentYear.toString(),
          link: '',
          description: '',
        });
        setAwardsView('form');
      }}
      addButtonText="Add award"
      emptyState={{
        icon: MedalIcon,
        buttonText: 'Add an award you received',
      }}
      renderList={() => (
        <>
          {sortedAwards.map((award: any, index: number, sortedArray: any[]) => {
            const { prevItem, nextItem, canMoveUp, canMoveDown } =
              getListAdjacency(sortedArray, index);
            return (
              <EditorListItem
                key={award.id}
                leftContent={award.year}
                title={award.title}
                subtitle={` from ${award.issuer}`}
                link={award.link}
                description={award.description}
                attachments={award.attachments}
                collaborators={award.collaborators}
                isHidden={award.hidden}
                canMoveUp={canMoveUp}
                canMoveDown={canMoveDown}
                onMoveUp={() => handleMoveUp(award, prevItem)}
                onMoveDown={() => handleMoveDown(award, nextItem)}
                onToggleVisibility={() => handleToggleVisibility(award)}
                onEdit={() => {
                  setCurrentAward(award);
                  setAwardsView('form');
                }}
                onDelete={() => setProjectToDelete(award.id)}
              />
            );
          })}
        </>
      )}
      renderForm={() => {
        if (!currentAward) return null;
        const fields = bindFields(currentAward, setCurrentAward);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title*"
                placeholder="My great award"
              />
              <YearField fields={fields} years={years} />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="issuer"
                label="Issuer*"
                placeholder="Apple"
              />
              <TextField
                fields={fields}
                name="link"
                label="Link to award"
                placeholder="https://example.com"
              />
            </div>

            <DescriptionField fields={fields} className="space-y-2 pt-2" />

            <CollaboratorsInput fields={fields} />

            <AttachmentsInput fields={fields} />
          </>
        );
      }}
    />
  );
}
