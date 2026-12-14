import { useState } from 'react';
import { AVATAR_URL } from '../data/seedData';

export const AVATAR_PRESETS = [
  { id: 'default', label: 'Foto Asli', icon: 'person', bg: 'bg-primary-soft text-primary' },
  { id: 'indigo', label: 'Indigo', icon: 'badge', bg: 'bg-primary-container text-on-primary-container' },
  { id: 'emerald', label: 'Hijau', icon: 'verified_user', bg: 'bg-success-container text-on-success-container' },
  { id: 'amber', label: 'Hangat', icon: 'wb_sunny', bg: 'bg-warning-container text-on-warning-container' },
  { id: 'rose', label: 'Cerah', icon: 'workspace_premium', bg: 'bg-error-container text-on-error-container' },
] as const;

interface ProfileAvatarProps {
  displayName: string;
  avatarPreset?: string;
  customAvatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export function ProfileAvatar({
  displayName,
  avatarPreset = 'default',
  customAvatarUrl,
  size = 'md',
}: ProfileAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-[13px]'
      : size === 'lg'
      ? 'w-16 h-16 text-[22px]'
      : 'w-11 h-11 text-[16px]';

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'KK';

  if (avatarPreset === 'custom' && customAvatarUrl) {
    return (
      <img
        src={customAvatarUrl}
        alt={`Foto profil ${displayName}`}
        className={`${sizeClass} rounded-full object-cover border-2 border-surface-container-lowest shadow-sm shrink-0 bg-primary-soft`}
      />
    );
  }

  if (avatarPreset === 'default' && !imgError) {
    return (
      <img
        src={AVATAR_URL}
        alt={`Foto profil ${displayName}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border-2 border-surface-container-lowest shadow-sm shrink-0 bg-primary-soft`}
      />
    );
  }

  const preset = AVATAR_PRESETS.find((p) => p.id === avatarPreset) ?? AVATAR_PRESETS[1];

  return (
    <div
      aria-label={`Logo profil ${displayName}`}
      className={`${sizeClass} rounded-full ${preset.bg} font-headline font-bold flex items-center justify-center border-2 border-surface-container-lowest shadow-sm shrink-0`}
    >
      {initials}
    </div>
  );
}
