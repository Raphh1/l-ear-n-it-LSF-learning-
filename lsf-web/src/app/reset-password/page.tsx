'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { ArcadeField } from '@/components/arcade/ArcadeField';
import { FormMessage } from '@/components/arcade/FormMessage';
import { SkewButton } from '@/components/arcade/SkewButton';
import { AccountShell } from '@/components/auth/AccountShell';
import { GameLoader } from '@/components/game/GameLoader';

interface ResetResponse {
  success: boolean;
  message: string;
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    setLoading(true);
    try {
      const data = await api.post<ResetResponse>('/api/account/password-reset/confirm', {
        email,
        token,
        newPassword: password,
        confirmPassword,
      });

      if (!data.success) throw new Error(data.message);

      setSuccess(true);
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la réinitialisation');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AccountShell kicker="Oups" kickerColor="orange" title="Lien invalide" intro="Ce lien de réinitialisation est invalide ou expiré.">
        <SkewButton href="/forgot-password" className="w-full">Demander un nouveau lien</SkewButton>
      </AccountShell>
    );
  }

  return (
    <AccountShell title="Nouveau mot de passe" intro="Entrez votre nouveau mot de passe ci-dessous.">
      {success ? (
        <FormMessage tone="success">Mot de passe réinitialisé avec succès ! Redirection vers la connexion...</FormMessage>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <ArcadeField
            id="password"
            label="Nouveau mot de passe"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            required
          />
          <ArcadeField
            id="confirmPassword"
            label="Confirmer le mot de passe"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
            required
          />

          {error && <FormMessage tone="error">{error}</FormMessage>}

          <SkewButton type="submit" disabled={loading} className="w-full">
            {loading ? 'Traitement...' : 'Réinitialiser'}
          </SkewButton>
        </form>
      )}
    </AccountShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<GameLoader />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
