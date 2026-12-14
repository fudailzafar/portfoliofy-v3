import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MEDIA_SECTION_PATHS } from '@/lib/mediaLinks';
import { MediaLinkPage, mediaMetadata } from '../../../mediaPage';

type Props = {
  params: Promise<{
    username: string;
    section: string;
    slug: string;
    id: string;
  }>;
};

const request = async ({ params }: Props) => {
  const { username, section, slug, id } = await params;
  // Only sections that carry media. /writing/<slug> is a post, not this.
  if (!MEDIA_SECTION_PATHS.includes(section)) notFound();
  return { username, id, path: `/${section}/${slug}/${id}` };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return mediaMetadata(await request(props));
}

export default async function SectionMediaPage(props: Props) {
  return <MediaLinkPage {...await request(props)} />;
}
