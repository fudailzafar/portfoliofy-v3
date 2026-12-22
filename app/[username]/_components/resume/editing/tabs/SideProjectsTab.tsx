import { useMemo } from 'react';
import { useTabEditor } from '@/hooks/useTabEditor';
import { useResumeList } from '@/hooks/useResumeList';
import { useResumeStore } from '@/store/useResumeStore';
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

const isSideProjectValid = (item: any) => !!item?.title && !!item?.year;

export function SideProjectsTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: sideProjects,
    handleSave: saveSideProject,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('sideProjects');

  const {
    view: sideProjectsView,
    setView: setSideProjectsView,
    current: currentSideProject,
    setCurrent: setCurrentSideProject,
  } = useTabEditor<any>({
    isValid: isSideProjectValid,
    onCommit: saveSideProject,
  });

  const moveItemToSection = useResumeStore((s) => s.moveItemToSection);

  const sortedSideProjects = useMemo(
    () => sortByDateDesc(sideProjects),
    [sideProjects],
  );

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Side Projects"
      view={sideProjectsView}
      itemsLength={sideProjects.length}
      onAdd={() => {
        setCurrentSideProject({
          title: '',
          year: currentYear.toString(),
          link: '',
          description: '',
        });
        setSideProjectsView('form');
      }}
      addButtonText="Add side project"
      emptyState={{
        icon: FolderSimpleIcon,
        buttonText: "Add a side project you're proud of",
      }}
      renderList={() => (
        <>
          {sortedSideProjects.map(
            (project: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);
              return (
                <EditorListItem
                  key={project.id}
                  leftContent={project.year}
                  title={project.title}
                  link={project.link}
                  description={project.description}
                  attachments={project.attachments}
                  collaborators={project.collaborators}
                  isHidden={project.hidden}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMoveUp={() => handleMoveUp(project, prevItem)}
                  onMoveDown={() => handleMoveDown(project, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(project)}
                  onEdit={() => {
                    setCurrentSideProject(project);
                    setSideProjectsView('form');
                  }}
                  onDelete={() => setProjectToDelete(project.id)}
                  menuActions={[
                    {
                      label: 'Move to Projects',
                      onSelect: () =>
                        moveItemToSection(
                          'sideProjects',
                          'projects',
                          project.id,
                        ),
                    },
                  ]}
                />
              );
            },
          )}
        </>
      )}
      renderForm={() => {
        if (!currentSideProject) return null;
        const fields = bindFields(currentSideProject, setCurrentSideProject);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title*"
                placeholder="My Side-Project"
              />
              <YearField fields={fields} years={years} includeOngoing />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="company"
                label="Company or client"
                placeholder="Acme inc."
              />
              <TextField
                fields={fields}
                name="link"
                label="Link to side-project"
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
