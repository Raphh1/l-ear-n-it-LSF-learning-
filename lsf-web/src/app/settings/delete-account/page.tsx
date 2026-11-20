'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/lib/api';
import { ArcadeField } from '@/components/arcade/ArcadeField';
import { FormMessage } from '@/components/arcade/FormMessage';
import { SkewButton } from '@/components/arcade/SkewButton';
import { AccountShell } from '@/components/auth/AccountShell';

interface DeleteResponse {
  success: boolean;
  message: string;
  exportedData?: string;
}

export default function DeleteAccountPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [step, setStep] = useState<'confirm' | 'password' | 'final'>('confirm');
  const [password, setPassword] = useState('');
  const [exportData, setExportData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleDeleteAccount = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await api.post<DeleteResponse>('/api/account/delete', {
        password,
        exportDataFirst: exportData,
      });

      if (!data.success) throw new Error(data.message || 'Erreur lors de la suppression');

      setSuccess(true);

      if (data.exportedData) {
        const blob = new Blob([data.exportedData], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `learn-it-data-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
      }

      setTimeout(async () => {
        await logout();
        router.push('/');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <p className="bg-chalk p-6 font-bold">Connecte-toi d&apos;abord pour gérer ton compte.</p>
      </div>
    );
  }

  if (success) {
    return (
      <AccountShell kicker="Compris" kickerColor="green" title="Compte supprimé" intro="Redirection en cours..." >
        <span className="sr-only">Ton compte a été supprimé.</span>
      </AccountShell>
    );
  }

  if (step === 'confirm') {
    return (
      <AccountShell kicker="Action définitive" kickerColor="orange" title="Supprimer le compte">
        <p className="text-lg">
          Cette action est <strong>définitive</strong>. Tu perdras l&apos;accès à tous tes progrès et données.
        </p>
        <FormMessage tone="info">Tu peux exporter tes données avant la suppression.</FormMessage>
        <div className="flex flex-col gap-3">
          <SkewButton onClick={() => setStep('password')} className="w-full bg-orange text-night">Je confirme, continuer</SkewButton>
          <SkewButton onClick={() => router.back()} className="w-full bg-white text-night">Annuler</SkewButton>
        </div>
      </AccountShell>
    );
  }

  return (
    <AccountShell kicker="Action définitive" kickerColor="orange" title="Confirmer la suppression">
      <ArcadeField id="password" label="Entre ton mot de passe" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" className="bg-white" />
      <label className="flex cursor-pointer items-center gap-3 font-bold">
        <input type="checkbox" checked={exportData} onChange={(e) => setExportData(e.target.checked)} className="h-5 w-5 accent-night" />
        Exporter mes données avant suppression
      </label>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <div className="flex flex-col gap-3">
        <SkewButton onClick={handleDeleteAccount} disabled={loading || !password} className="w-full bg-orange text-night">
          {loading ? 'Suppression en cours...' : 'Supprimer définitivement'}
        </SkewButton>
        <SkewButton onClick={() => setStep('confirm')} disabled={loading} className="w-full bg-white text-night">Retour</SkewButton>
      </div>
    </AccountShell>
  );
}
