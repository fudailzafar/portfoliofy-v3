import { classifyHost } from '@/lib/site';
import type { ResumeDataSchemaType } from '@/lib/resume';

type Design = NonNullable<ResumeDataSchemaType['design']>;
type CustomTheme = Exclude<Design['theme'], 'default'>;

// Matches --theme-bg in globals.css; the browser's top bar needs the value.
export const THEME_BACKGROUNDS: Record<CustomTheme, string> = {
  brutalist: '#bbbbbb',
  swiss: '#e25336',
  klein: '#002fa7',
  red: '#fdf2f1',
  green: '#edfced',
  blue: '#edf5fd',
  albers: '#f7e3ea',
};

/**
 * The owner's theme and font. They apply on their subdomain or custom domain;
 * portfoliofy.site itself is only ever light or dark.
 */
export function getSiteLook(
  host: string | null | undefined,
  design?: Pick<Design, 'theme' | 'typography'>,
) {
  const isOwnerSite = classifyHost(host).kind !== 'main';
  const theme = design?.theme;

  return {
    theme: isOwnerSite && theme && theme !== 'default' ? theme : null,
    typography: (isOwnerSite && design?.typography) || 'sans',
  };
}
