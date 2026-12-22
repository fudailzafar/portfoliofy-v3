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
import { MicrophoneIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';
const isSpeakingValid = (item: any) => !!item?.title && !!item?.year;

export function SpeakingTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: speaking,
    handleSave: saveSpeaking,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('speaking');

  const {
    view: speakingView,
    setView: setSpeakingView,
    current: currentSpeaking,
    setCurrent: setCurrentSpeaking,
  } = useTabEditor<any>({ isValid: isSpeakingValid, onCommit: saveSpeaking });

  const sortedSpeaking = useMemo(() => sortByDateDesc(speaking), [speaking]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Speaking"
      view={speakingView}
      itemsLength={speaking.length}
      onAdd={() => {
        setCurrentSpeaking({
          title: '',
          year: currentYear.toString(),
          organization: '',
          link: '',
          location: '',
        });
        setSpeakingView('form');
      }}
      addButtonText="Add engagement"
      emptyState={{
        icon: MicrophoneIcon,
        buttonText: "Add a talk you've given",
      }}
      renderList={() => (
        <>
          {sortedSpeaking.map(
            (engagement: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);

              return (
                <EditorListItem
                  key={engagement.id}
                  leftContent={engagement.year}
                  title={engagement.title}
                  subtitle={
                    engagement.organization
                      ? ` at ${engagement.organization}`
                      : undefined
                  }
                  link={engagement.link}
                  location={engagement.location}
                  description={engagement.description}
                  attachments={engagement.attachments}
                  collaborators={engagement.collaborators}
                  isHidden={engagement.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(engagement, prevItem)}
                  onMoveDown={() => handleMoveDown(engagement, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(engagement)}
                  onEdit={() => {
                    setCurrentSpeaking(engagement);
                    setSpeakingView('form');
                  }}
                  onDelete={() => setProjectToDelete(engagement.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentSpeaking) return null;
        const fields = bindFields(currentSpeaking, setCurrentSpeaking);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Talk title*"
                placeholder="My great talk"
              />
              <YearField fields={fields} years={years} />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="organization"
                label="Event"
                placeholder="SXSW"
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
