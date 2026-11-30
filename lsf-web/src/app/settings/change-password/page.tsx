'use client';

import { FormEvent, useState } from 'react';
import { API_URL } from '@/lib/api';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeField } from '@/components/arcade/ArcadeField';
import { FormMessage } from '@/components/arcade/FormMessage';
import { SkewButton } from '@/components/arcade/SkewButton';
import { AccountShell } from '@/components/auth/AccountShell';

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/account/password/change`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // cookie de session httpOnly
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Erreur lors de la mise à jour du mot de passe.');
      }

      setSuccess('Mot de passe mis à jour avec succès.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-md px-4 pt-10">
        <ArcadeBackLink href="/settings">Paramètres</ArcadeBackLink>
      </div>
      <AccountShell kicker="Sécurité" title="Changer le mot de passe">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <ArcadeField id="currentPassword" label="Mot de passe actuel" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" required />
          <ArcadeField id="newPassword" label="Nouveau mot de passe" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Au moins 8 caractères" autoComplete="new-password" required />
          <ArcadeField id="confirmPassword" label="Confirmer le nouveau mot de passe" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Répète le nouveau mot de passe" autoComplete="new-password" required />

          {error && <FormMessage tone="error">{error}</FormMessage>}
          {success && <FormMessage tone="success">{success}</FormMessage>}

          <SkewButton type="submit" disabled={loading} className="w-full">
            {loading ? 'Mise à jour en cours...' : 'Mettre à jour le mot de passe'}
          </SkewButton>
        </form>
      </AccountShell>
    </div>
  );
}
