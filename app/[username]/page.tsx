import { permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { parseLegacyTab, tabPath } from '@/lib/seo';
import {
  getProfileBasePath,
  ProfileTabPage,
  profileMetadata,
} from './profilePage';

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return profileMetadata(username, 'about');
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const { username } = await params;

  // Writing and Gallery used to be ?tab= addresses; they now have paths.
  const legacyTab = parseLegacyTab((await searchParams).tab);
  if (legacyTab) {
    permanentRedirect(
      `${await getProfileBasePath(username)}${tabPath(legacyTab)}`,
    );
  }

  return <ProfileTabPage username={username} tab="about" />;
}
