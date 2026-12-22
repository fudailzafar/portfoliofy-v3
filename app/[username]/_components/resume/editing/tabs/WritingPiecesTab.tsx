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
import { PenNibIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';
const isWritingValid = (item: any) => !!item?.title && !!item?.year;

// The Writing *section* (a list of published pieces), not the Writing
// panel that manages pages.
export function WritingPiecesTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: writing,
    handleSave: saveWriting,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('writing');

  const {
    view: writingView,
    setView: setWritingView,
    current: currentWriting,
    setCurrent: setCurrentWriting,
  } = useTabEditor<any>({ isValid: isWritingValid, onCommit: saveWriting });

  const sortedWriting = useMemo(() => sortByDateDesc(writing), [writing]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Writing"
      view={writingView}
      itemsLength={writing.length}
      onAdd={() => {
        setCurrentWriting({
          title: '',
          year: currentYear.toString(),
          publication: '',
          link: '',
          description: '',
        });
        setWritingView('form');
      }}
      addButtonText="Add piece"
      emptyState={{
        icon: PenNibIcon,
        buttonText: "Add something great you've written",
      }}
      renderList={() => (
        <>
          {sortedWriting.map(
            (piece: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);

              return (
                <EditorListItem
                  key={piece.id}
                  leftContent={piece.year}
                  title={piece.title}
                  subtitle={
                    piece.publication ? `, ${piece.publication}` : undefined
                  }
                  link={piece.link}
                  description={piece.description}
                  attachments={piece.attachments}
                  collaborators={piece.collaborators}
                  isHidden={piece.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(piece, prevItem)}
                  onMoveDown={() => handleMoveDown(piece, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(piece)}
                  onEdit={() => {
                    setCurrentWriting(piece);
                    setWritingView('form');
                  }}
                  onDelete={() => setProjectToDelete(piece.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentWriting) return null;
        const fields = bindFields(currentWriting, setCurrentWriting);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title*"
                placeholder="My great piece"
              />
              <YearField fields={fields} years={years} />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="publication"
                label="Publication"
                placeholder="Jacobin Magazine"
              />
              <TextField
                fields={fields}
                name="link"
                label="Link"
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
