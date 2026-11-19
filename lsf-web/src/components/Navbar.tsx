'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useProgressStore } from '@/store/progressStore';
import { LogOut, User, Menu, X } from 'lucide-react';
import { ArcadeTitle } from '@/components/arcade/ArcadeTitle';
import { CutBlock } from '@/components/arcade/CutBlock';
import { SkewButton } from '@/components/arcade/SkewButton';
import type { ArcadeColor } from '@/components/arcade/palette';

const navLinks: { href: string; label: string; color: ArcadeColor }[] = [
  { href: '/', label: 'Accueil', color: 'yellow' },
  { href: '/modules', label: 'Modules', color: 'green' },
  { href: '/dictionnaire', label: 'Dictionnaire', color: 'blue' },
  { href: '/jeux', label: 'Jeux', color: 'orange' },
];

const linkText = 'font-title font-extrabold uppercase italic';
const hoverLine = 'hover:underline hover:decoration-2 hover:decoration-night hover:underline-offset-4';

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href);
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const resetProgress = useProgressStore(s => s.reset);
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    await logout();
    resetProgress();
    setOpen(false);
    router.push('/');
  }

  return (
    <header className="border-b-2 border-night bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-1" onClick={() => setOpen(false)}>
          <ArcadeTitle as="span" size="md">
            L&apos;ear&apos;n{' '}
            <CutBlock as="span" color="orange" cut="sm" className="px-1.5">it</CutBlock>
          </ArcadeTitle>
        </Link>

        <nav className="hidden items-center gap-4 md:flex">
          {navLinks.map(link =>
            isActive(pathname, link.href) ? (
              <Link key={link.href} href={link.href} aria-current="page" className={`text-lg ${linkText}`}>
                <CutBlock as="span" color={link.color} cut="sm" className="block px-3 py-0.5">{link.label}</CutBlock>
              </Link>
            ) : (
              <Link key={link.href} href={link.href} className={`px-3 py-0.5 text-lg ${linkText} ${hoverLine}`}>
                {link.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link href="/profile" className={`hidden items-center gap-2 sm:flex ${linkText} ${hoverLine}`}>
                <User className="h-4 w-4" />
                <span className="max-w-32 truncate">{user.username}</span>
              </Link>
              <button onClick={handleLogout} className="hidden p-1.5 hover:bg-chalk md:inline-flex" aria-label="Déconnexion">
                <LogOut className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={`hidden sm:inline ${linkText} ${hoverLine}`}>Connexion</Link>
              <SkewButton href="/register" className="px-4 py-1.5 text-base">S&apos;inscrire</SkewButton>
            </>
          )}
          <button
            onClick={() => setOpen(o => !o)}
            className="p-1.5 hover:bg-chalk md:hidden"
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t-2 border-night bg-white px-4 pb-4 md:hidden">
          <div className="flex flex-col gap-2 pt-3">
            {navLinks.map(link =>
              isActive(pathname, link.href) ? (
                <Link key={link.href} href={link.href} aria-current="page" onClick={() => setOpen(false)} className={`text-2xl ${linkText}`}>
                  <CutBlock as="span" color={link.color} className="block px-4 py-2">{link.label}</CutBlock>
                </Link>
              ) : (
                <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className={`px-4 py-2 text-2xl ${linkText} ${hoverLine}`}>
                  {link.label}
                </Link>
              ),
            )}
            {user ? (
              <div className="mt-2 flex items-center justify-between gap-3 border-t-2 border-chalk px-4 pt-3">
                <Link href="/profile" onClick={() => setOpen(false)} className={`flex items-center gap-2 ${linkText}`}>
                  <User className="h-4 w-4" /> <span className="max-w-48 truncate">{user.username}</span>
                </Link>
                <button onClick={handleLogout} className="p-1.5 hover:bg-chalk" aria-label="Déconnexion">
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} className={`px-4 py-2 text-2xl ${linkText} ${hoverLine}`}>
                Connexion
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
