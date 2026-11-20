'use client';

import Link from 'next/link';
import { API_URL } from '@/lib/api';
import { KeyRound, Lock, Download, Trash2, ArrowRight } from 'lucide-react';
import { ArcadeBackLink } from '@/components/arcade/ArcadeBackLink';
import { ArcadeHeader } from '@/components/arcade/ArcadeHeader';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { insetFocus, slantRight, type ArcadeColor } from '@/components/arcade/palette';
import { cn } from '@/lib/utils';

function Row({ icon, color, title, description, danger }: {
  icon: React.ReactNode;
  color: ArcadeColor;
  title: string;
  description: string;
  danger?: boolean;
}) {
  return (
    <>
      <CutBlock as="span" color={color} cut="sm" className="flex h-12 w-12 shrink-0 items-center justify-center">{icon}</CutBlock>
      <span className="flex min-w-0 flex-1 flex-col text-left">
        <span className="font-title text-lg font-extrabold uppercase italic">{title}{danger && <span className="sr-only"> (action définitive)</span>}</span>
        <span className="text-night/75">{description}</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" strokeWidth={2.5} aria-hidden="true" />
    </>
  );
}

const rowClass = cn('group flex w-full items-center gap-4 bg-white py-4 pl-4 pr-8 hover:bg-night/10', slantRight, insetFocus);

export default function SettingsPage() {
  const handleExportData = async () => {
    try {
      const response = await fetch(`${API_URL}/api/account/export-data`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Erreur lors de l\'export');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `learn-it-data-export-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Erreur lors de l\'export des données');
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-10 md:py-14">
      <ArcadeBackLink href="/profile">Profil</ArcadeBackLink>

      <ArcadeHeader watermark="Compte" kicker="Compte" kickerColor="blue" title="Paramètres">
        Gère ta sécurité et tes données personnelles.
      </ArcadeHeader>

      <section className="flex flex-col gap-3">
        <ArcadeTitle as="h2" size="md">Sécurité</ArcadeTitle>
        <Link href="/settings/change-password" className={rowClass}>
          <Row icon={<KeyRound className="h-6 w-6" aria-hidden="true" />} color="yellow" title="Changer le mot de passe" description="Mettre à jour ton mot de passe" />
        </Link>
        <Link href="/forgot-password" className={rowClass}>
          <Row icon={<Lock className="h-6 w-6" aria-hidden="true" />} color="blue" title="Mot de passe oublié" description="Recevoir un lien de réinitialisation par email" />
        </Link>
      </section>

      <section className="flex flex-col gap-3">
        <ArcadeTitle as="h2" size="md">Tes données</ArcadeTitle>
        <button type="button" onClick={handleExportData} className={rowClass}>
          <Row icon={<Download className="h-6 w-6" aria-hidden="true" />} color="green" title="Exporter mes données" description="Télécharger une copie de tes données" />
        </button>
        <Link href="/settings/delete-account" className={rowClass}>
          <Row icon={<Trash2 className="h-6 w-6" aria-hidden="true" />} color="orange" title="Supprimer le compte" description="Supprimer définitivement ton compte et tes données" danger />
        </Link>
      </section>
    </div>
  );
}
