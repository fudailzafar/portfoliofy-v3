import { ResumeDataSchemaType } from '@/lib/resume';
import { PreviewSection } from './shared/PreviewSection';
import { PreviewListItem } from './shared/PreviewListItem';
import { AttachmentsPreview } from './AttachmentsPreview';
import { shortenUrl } from '@/lib/displayUrl';

export function Showcase({
  showcase,
}: {
  showcase?: ResumeDataSchemaType['showcase'];
}) {
  const strips =
    showcase?.filter((s) => !s.hidden && s.attachments.length > 0) || [];

  if (strips.length === 0) {
    return null;
  }

  return (
    <PreviewSection id="showcase-section" title="Showcase">
      {strips.map((strip, idx) => (
        <div key={strip.id || idx}>
          <PreviewListItem
            leftContent={strip.year}
            // Untitled strips with a link show the link, not a lone arrow.
            title={strip.title || (strip.link ? shortenUrl(strip.link) : '')}
            link={strip.link}
          />
          <AttachmentsPreview attachments={strip.attachments} large />
        </div>
      ))}
    </PreviewSection>
  );
}
