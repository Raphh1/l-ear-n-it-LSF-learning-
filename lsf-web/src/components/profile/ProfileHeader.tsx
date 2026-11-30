'use client';

import { Check, Edit2, X } from 'lucide-react';
import type { User } from '@/lib/types';
import { ArcadeField } from '@/components/arcade/ArcadeField';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { FormMessage } from '@/components/arcade/FormMessage';
import { SkewButton } from '@/components/arcade/SkewButton';

interface Props {
  user: User;
  level: number;
  isEditing: boolean;
  editUsername: string;
  editEmail: string;
  isSaving: boolean;
  errorMsg: string;
  onEditOpen: () => void;
  onEditCancel: () => void;
  onSave: () => void;
  onUsernameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
}

export function ProfileHeader({
  user, level, isEditing,
  editUsername, editEmail, isSaving, errorMsg,
  onEditOpen, onEditCancel, onSave, onUsernameChange, onEmailChange,
}: Props) {
  return (
    <CutBlock color="white" cut="lg" className="flex flex-col items-start gap-6 p-6 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <CutBlock color="yellow" className="flex h-24 w-24 items-center justify-center font-title text-5xl font-extrabold italic" aria-hidden="true">
          {user.username[0]?.toUpperCase() ?? 'U'}
        </CutBlock>
        <span className="absolute -bottom-3 -right-3 flex h-10 w-10 items-center justify-center bg-night font-title font-extrabold text-white" aria-label={`Niveau ${level}`}>
          {level}
        </span>
      </div>

      <div className="w-full min-w-0 flex-1">
        {!isEditing ? (
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <ArcadeTitle as="h1" size="lg" className="truncate">{user.username}</ArcadeTitle>
              <p className="truncate text-night/75">{user.email}</p>
              <p className="mt-1 text-sm font-bold">
                Membre depuis{' '}
                {new Date(user.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <SkewButton onClick={onEditOpen} className="bg-white px-4 py-1.5 text-base text-night">
              <Edit2 className="h-4 w-4" aria-hidden="true" /> Modifier
            </SkewButton>
          </div>
        ) : (
          <div className="flex w-full flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ArcadeField id="profile-username" label="Nom d'utilisateur" className="bg-white" value={editUsername} onChange={(e) => onUsernameChange(e.target.value)} disabled={isSaving} autoComplete="username" />
              <ArcadeField id="profile-email" label="Email" type="email" className="bg-white" value={editEmail} onChange={(e) => onEmailChange(e.target.value)} disabled={isSaving} autoComplete="email" />
            </div>

            {errorMsg && <FormMessage tone="error">{errorMsg}</FormMessage>}

            <div className="flex flex-wrap gap-3">
              <SkewButton onClick={onSave} disabled={isSaving} className="px-4 py-1.5 text-base">
                <Check className="h-4 w-4" aria-hidden="true" /> {isSaving ? 'Enregistrement...' : 'Enregistrer'}
              </SkewButton>
              <SkewButton onClick={onEditCancel} disabled={isSaving} className="bg-white px-4 py-1.5 text-base text-night">
                <X className="h-4 w-4" aria-hidden="true" /> Annuler
              </SkewButton>
            </div>
          </div>
        )}
      </div>
    </CutBlock>
  );
}
