import type { Metadata } from 'next';
import { MediaLinkPage, mediaMetadata } from '../../mediaPage';

type Props = { params: Promise<{ username: string; id: string }> };

const request = async ({ params }: Props) => {
  const { username, id } = await params;
  return { username, id, path: `/gallery/${id}` };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  return mediaMetadata(await request(props));
}

export default async function GalleryMediaPage(props: Props) {
  return <MediaLinkPage {...await request(props)} />;
}
