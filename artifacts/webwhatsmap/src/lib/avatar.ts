import { AvatarConfig } from '@workspace/api-client-react';

export function getAvatarUrl(config: AvatarConfig | null | undefined): string {
  if (!config) {
    return `https://api.dicebear.com/9.x/lorelei/svg?seed=fallback`;
  }
  const style = config.avatarStyle || 'lorelei';
  const seed = `${config.hairStyle}-${config.hairColor}-${config.skinTone}-${config.eyeStyle}-${config.gender}-${config.outfitColor}-${config.accessories?.join('')}`;
  
  // For transparent or no outfit color, don't set a background
  let bgParam = '';
  if (config.outfitColor && config.outfitColor.startsWith('#')) {
    bgParam = `&backgroundColor=${config.outfitColor.substring(1)}`;
  }
  
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}${bgParam}`;
}
