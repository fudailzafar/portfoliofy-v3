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
import { FolderSimpleIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';

const isFeatureValid = (item: any) => !!item?.title && !!item?.year;

export function FeaturesTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: features,
    handleSave: saveFeature,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('features');

  const {
    view: featuresView,
    setView: setFeaturesView,
    current: currentFeature,
    setCurrent: setCurrentFeature,
  } = useTabEditor<any>({ isValid: isFeatureValid, onCommit: saveFeature });

  const sortedFeatures = useMemo(() => sortByDateDesc(features), [features]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Features"
      view={featuresView}
      itemsLength={features.length}
      onAdd={() => {
        setCurrentFeature({
          title: '',
          year: currentYear.toString(),
          link: '',
          location: '',
          description: '',
        });
        setFeaturesView('form');
      }}
      addButtonText="Add feature"
      emptyState={{
        icon: FolderSimpleIcon,
        buttonText: 'Add a feature',
      }}
      renderList={() => (
        <>
          {sortedFeatures.map(
            (feature: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);
              return (
                <EditorListItem
                  key={feature.id}
                  leftContent={feature.year}
                  title={feature.title}
                  subtitle={
                    feature.location ? ` on ${feature.location}` : undefined
                  }
                  link={feature.link}
                  description={feature.description}
                  attachments={feature.attachments}
                  collaborators={feature.collaborators}
                  isHidden={feature.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(feature, prevItem)}
                  onMoveDown={() => handleMoveDown(feature, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(feature)}
                  onEdit={() => {
                    setCurrentFeature(feature);
                    setFeaturesView('form');
                  }}
                  onDelete={() => setProjectToDelete(feature.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentFeature) return null;
        const fields = bindFields(currentFeature, setCurrentFeature);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Thing done*"
                placeholder="My great feature"
              />
              <YearField fields={fields} years={years} includeOngoing />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="location"
                label="Where"
                placeholder="The Verge"
              />
              <TextField
                fields={fields}
                name="link"
                label="Link to feature"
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
