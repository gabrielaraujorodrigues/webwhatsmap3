import { AvatarConfig } from '@workspace/api-client-react';

// Modern iPhone-style avatar styles from DiceBear
export const AVATAR_STYLES = [
  { id: 'notionists', label: 'Cartoon' },
  { id: 'avataaars', label: 'iPhone' },
  { id: 'lorelei', label: 'Ilustrado' },
  { id: 'fun-emoji', label: 'Emoji' },
  { id: 'bottts', label: 'Robô' },
];

export function getAvatarUrl(config: AvatarConfig | null | undefined): string {
  if (!config) {
    return `https://api.dicebear.com/9.x/notionists/svg?seed=fallback&backgroundColor=0a0a0f`;
  }

  const style = config.avatarStyle || 'notionists';
  const seed = encodeURIComponent(
    `${config.hairStyle}-${config.hairColor}-${config.skinTone}-${config.eyeStyle}-${config.gender}-${config.outfitColor}`
  );

  const params = new URLSearchParams({ seed });

  // Background color for the avatar (dark)
  params.set('backgroundColor', '0d0d14');

  // Style-specific options
  if (style === 'avataaars') {
    // avataaars supports rich customization
    if (config.gender === 'female') {
      params.set('top[]', 'longHair,bob,curly');
    }
  }

  if (style === 'notionists') {
    params.set('blink', 'false');
  }

  return `https://api.dicebear.com/9.x/${style}/svg?${params.toString()}`;
}
