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

const isProjectValid = (item: any) => !!item?.title && !!item?.year;

export function ProjectsTab({
  years,
  setProjectToDelete,
}: {
  years: number[];
  setProjectToDelete: (id: string) => void;
}) {
  const {
    items: projects,
    handleSave: saveProject,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<any>('projects');

  const {
    view: projectsView,
    setView: setProjectsView,
    current: currentProject,
    setCurrent: setCurrentProject,
  } = useTabEditor<any>({ isValid: isProjectValid, onCommit: saveProject });

  const moveItemToSection = useResumeStore((s) => s.moveItemToSection);

  const sortedProjects = useMemo(() => sortByDateDesc(projects), [projects]);

  const currentYear = new Date().getFullYear();

  return (
    <ListTabLayout
      title="Projects"
      view={projectsView}
      itemsLength={projects.length}
      onAdd={() => {
        setCurrentProject({
          title: '',
          year: currentYear.toString(),
          company: '',
          link: '',
          description: '',
        });
        setProjectsView('form');
      }}
      addButtonText="Add project"
      emptyState={{
        icon: FolderSimpleIcon,
        buttonText: "Add a work project you're proud of",
      }}
      renderList={() => (
        <>
          {sortedProjects.map(
            (project: any, index: number, sortedArray: any[]) => {
              const { prevItem, nextItem, canMoveUp, canMoveDown } =
                getListAdjacency(sortedArray, index);
              return (
                <EditorListItem
                  key={project.id}
                  leftContent={project.year}
                  title={project.title}
                  subtitle={
                    project.company ? ` at ${project.company}` : undefined
                  }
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
                    setCurrentProject(project);
                    setProjectsView('form');
                  }}
                  onDelete={() => setProjectToDelete(project.id)}
                  menuActions={[
                    {
                      label: 'Move to Side Projects',
                      onSelect: () =>
                        moveItemToSection(
                          'projects',
                          'sideProjects',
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
        if (!currentProject) return null;
        const fields = bindFields(currentProject, setCurrentProject);
        return (
          <>
            <div className="grid grid-cols-2 gap-6">
              <TextField
                fields={fields}
                name="title"
                label="Title*"
                placeholder="My Great Project"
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
                label="Link to project"
                placeholder="https://example.com"
              />
            </div>

            <CollaboratorsInput fields={fields} />

            <DescriptionField fields={fields} className="space-y-2 pt-2" />

            <AttachmentsInput fields={fields} />
          </>
        );
      }}
    />
  );
}
