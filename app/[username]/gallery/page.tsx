import type { Metadata } from 'next';
import { ProfileTabPage, profileMetadata } from '../profilePage';

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return profileMetadata(username, 'gallery');
}

export default async function GalleryPage({ params }: Props) {
  const { username } = await params;
  return <ProfileTabPage username={username} tab="gallery" />;
}
