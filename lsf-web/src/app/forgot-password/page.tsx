'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ArcadeField } from '@/components/arcade/ArcadeField';
import { FormMessage } from '@/components/arcade/FormMessage';
import { SkewButton } from '@/components/arcade/SkewButton';
import { textLink } from '@/components/arcade/palette';
import { AccountShell } from '@/components/auth/AccountShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      await api.post('/api/account/password-reset/request', { email });
      setMessage('Si un compte existe avec cet email, un lien de réinitialisation vous a été envoyé.');
      setEmail('');
    } catch {
      setError('Une erreur est survenue. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountShell kicker="Pas de panique" title="Mot de passe oublié ?" intro="Entrez votre email pour recevoir un lien de réinitialisation.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <ArcadeField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
          autoComplete="email"
          required
        />

        {message && <FormMessage tone="success">{message}</FormMessage>}
        {error && <FormMessage tone="error">{error}</FormMessage>}

        <SkewButton type="submit" disabled={loading} className="w-full">
          {loading ? 'Envoi en cours...' : 'Envoyer le lien'}
        </SkewButton>
      </form>

      <p className="border-t-2 border-night pt-4 text-center">
        <Link href="/login" className={textLink}>← Retour à la connexion</Link>
      </p>
    </AccountShell>
  );
}
