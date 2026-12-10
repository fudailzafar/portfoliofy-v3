import { useState } from 'react';
import { useTabEditor } from '@/hooks/useTabEditor';
import { useResumeList } from '@/hooks/useResumeList';
import { useResumeStore } from '@/store/useResumeStore';
import { ListTabLayout } from '@/components/composite/ListTabLayout';
import { MediaUploadDialog } from '@/components/composite/MediaUploadDialog';
import { FormInput } from '@/components/ui/form-input';
import { EditorListItem } from '../shared/EditorListItem';
import { AttachmentsPreview } from '../../preview/AttachmentsPreview';
import { ImagesIcon } from '@phosphor-icons/react/ssr';
import { toast } from 'sonner';
import { GALLERY_MAX_PHOTOS, type GalleryPhotoSchemaType } from '@/lib/resume';

export function GalleryTab({
  setProjectToDelete,
}: {
  setProjectToDelete: (id: string) => void;
}) {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const updateResume = useResumeStore((s) => s.updateResume);
  const {
    items: photos,
    handleSave,
    handleMoveUp,
    handleMoveDown,
    handleToggleVisibility,
  } = useResumeList<GalleryPhotoSchemaType>('gallery');

  // A caption is optional, so every photo can be saved.
  const { view, setView, current, setCurrent } =
    useTabEditor<GalleryPhotoSchemaType>({
      isValid: () => true,
      onCommit: handleSave,
    });

  // Each uploaded file becomes its own photo, newest first.
  const addPhotos = (uploaded: GalleryPhotoSchemaType[]) => {
    const room = GALLERY_MAX_PHOTOS - photos.length;
    if (uploaded.length > room) {
      toast.error(
        `A gallery holds up to ${GALLERY_MAX_PHOTOS} photos, so ${uploaded.length - Math.max(room, 0)} weren't added.`,
      );
    }
    updateResume({
      gallery: [
        ...uploaded
          .slice(0, Math.max(room, 0))
          .map((a) => ({ ...a, caption: '', hidden: false })),
        ...photos,
      ],
    });
  };

  return (
    <>
      <ListTabLayout
        title="Photos"
        view={view}
        itemsLength={photos.length}
        onAdd={() => setIsUploadOpen(true)}
        addButtonText="Add photos"
        emptyState={{
          icon: ImagesIcon,
          buttonText: 'Add photos and videos to your gallery',
        }}
        renderList={() => (
          <>
            {photos.map((photo, index) => {
              // Photos have no dates, so the list is in the order they appear.
              const prevItem = photos[index - 1];
              const nextItem = photos[index + 1];
              return (
                <EditorListItem
                  key={photo.id}
                  leftContent={photo.type === 'video' ? 'Video' : 'Photo'}
                  title={photo.caption || 'No caption'}
                  attachments={[photo]}
                  isHidden={photo.hidden}
                  canMoveUp={!!prevItem}
                  canMoveDown={!!nextItem}
                  onMoveUp={() => handleMoveUp(photo, prevItem)}
                  onMoveDown={() => handleMoveDown(photo, nextItem)}
                  onToggleVisibility={() => handleToggleVisibility(photo)}
                  onEdit={() => {
                    setCurrent(photo);
                    setView('form');
                  }}
                  onDelete={() => setProjectToDelete(photo.id)}
                />
              );
            })}
          </>
        )}
        renderForm={() =>
          current ? (
            <>
              <FormInput
                id="caption"
                label="Caption"
                value={current.caption || ''}
                maxLength={300}
                onChange={(e) =>
                  setCurrent({ ...current, caption: e.target.value })
                }
                placeholder="Morning light in Fort Kochi"
              />
              <AttachmentsPreview attachments={[current]} />
            </>
          ) : null
        }
      />

      <MediaUploadDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        existingAttachments={[]}
        onSave={(uploaded) => addPhotos(uploaded as GalleryPhotoSchemaType[])}
      />
    </>
  );
}
