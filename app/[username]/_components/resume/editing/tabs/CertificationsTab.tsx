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
import { CertificateIcon } from '@phosphor-icons/react/ssr';
import { sortByDateDesc, getListAdjacency } from '@/lib/resume';

const isCertificationValid = (item: any) =>
  !!item?.title && !!item?.year && !!item?.issuer;

export function CertificationsTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: certifications,
    handleSave: saveCertification,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('certifications');

  const {
    view: certificationsView,
    setView: setCertificationsView,
    current: currentCertification,
    setCurrent: setCurrentCertification,
  } = useTabEditor<any>({
    isValid: isCertificationValid,
    onCommit: saveCertification,
  });

  const sortedCertifications = useMemo(
    () => sortByDateDesc(certifications),
    [certifications],
  );

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Certifications"
      view={certificationsView}
      itemsLength={certifications.length}
      onAdd={() => {
        setCurrentCertification({
          title: '',
          issuer: '',
          year: currentYear.toString(),
          link: '',
          description: '',
        });
        setCertificationsView('form');
      }}
      addButtonText="Add certification"
      emptyState={{
        icon: CertificateIcon,
        buttonText: 'Add a certification you received',
      }}
      renderList={() => (
        <>
          {sortedCertifications.map(
            (certification: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);
              return (
                <EditorListItem
                  key={certification.id}
                  leftContent={certification.year}
                  title={certification.title}
                  subtitle={` from ${certification.issuer}`}
                  link={certification.link}
                  description={certification.description}
                  attachments={certification.attachments}
                  collaborators={certification.collaborators}
                  isHidden={certification.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(certification, prevItem)}
                  onMoveDown={() => handleMoveDown(certification, nextItem)}
                  onToggleVisibility={() =>
                    handleToggleVisibility(certification)
                  }
                  onEdit={() => {
                    setCurrentCertification(certification);
                    setCertificationsView('form');
                  }}
                  onDelete={() => setProjectToDelete(certification.id)}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentCertification) return null;
        const fields = bindFields(
          currentCertification,
          setCurrentCertification,
        );
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title*"
                placeholder="My certification"
              />
              <YearField fields={fields} years={years} />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="issuer"
                label="Issuer*"
                placeholder="Issuing organization"
              />
              <TextField
                fields={fields}
                name="link"
                label="Link to certification"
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
