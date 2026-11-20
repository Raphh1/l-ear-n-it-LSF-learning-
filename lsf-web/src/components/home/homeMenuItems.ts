import type { MenuItem, MenuPreviewData } from '@/components/arcade/menu/types';
import { GAME_MODES } from '@/lib/games';

export interface HomeMenuData {
  username: string | null;
  continueTo: { moduleTitle: string; lessonTitle: string; lessonId: string; number: number; moduleStars: string } | null;
  signCount: number | null;
  moduleCount: number | null;
  daily: { alreadyPlayed: boolean; wasCorrect: boolean | null } | null;
  leaderboard: { username: string; totalScore: number; rank: number }[];
  dueCount: number | null;
  quests: { done: number; total: number } | null;
}

const fr = (n: number | null) => (n === null ? '—' : n.toLocaleString('fr-FR'));

function preview(kicker: string, title: string, stats: MenuPreviewData['stats'], action: string, chips?: string[]): MenuPreviewData {
  return { kicker, title, letter: title.charAt(0).toUpperCase(), stats, action, chips };
}

function firstItem(data: HomeMenuData): MenuItem {
  if (!data.username) {
    return {
      id: 'commencer', label: 'Commencer', subtitle: "Crée ton compte, c'est gratuit", href: '/register', color: 'orange',
      preview: preview('Bienvenue', 'Apprends la LSF en jouant', [
        { label: 'Signes', value: fr(data.signCount) },
        { label: 'Modules', value: fr(data.moduleCount) },
      ], "S'inscrire"),
    };
  }

  const c = data.continueTo;
  if (!c) {
    return {
      id: 'continuer', label: 'Continuer', subtitle: 'Choisis ton premier module', href: '/modules', color: 'orange',
      preview: preview('Continuer', 'Modules', [{ label: 'Modules', value: fr(data.moduleCount) }], 'Choisir'),
    };
  }

  return {
    id: 'continuer', label: 'Continuer', subtitle: `${c.moduleTitle} · leçon ${c.number}`, href: `/lessons/${c.lessonId}`, color: 'orange',
    preview: preview('Continuer', c.lessonTitle, [
      { label: 'Étoiles du module', value: c.moduleStars },
      { label: 'Leçon', value: String(c.number) },
    ], 'Jouer'),
  };
}

function dailyTitle(daily: HomeMenuData['daily']) {
  if (!daily?.alreadyPlayed) return 'À jouer';
  return daily.wasCorrect ? 'Réussi' : 'Raté';
}

function rankSubtitle(data: HomeMenuData) {
  const me = data.leaderboard.find(e => e.username === data.username);
  if (!me) return 'Les meilleurs joueurs';
  return me.rank === 1 ? 'Tu es en tête' : `Tu es ${me.rank}e`;
}

export function buildHomeMenuItems(data: HomeMenuData): MenuItem[] {
  const top3 = data.leaderboard.slice(0, 3).map(e => ({ label: e.username, value: fr(e.totalScore) }));

  const playStats = [{ label: 'Modes de jeu', value: String(GAME_MODES.length) }];
  if (data.dueCount !== null) playStats.push({ label: 'Signes à réviser', value: fr(data.dueCount) });

  const dailyStats = [{ label: 'Signe du jour', value: '1' }];
  if (data.quests) dailyStats.push({ label: 'Quêtes du jour', value: `${data.quests.done} / ${data.quests.total}` });

  return [
    firstItem(data),
    {
      id: 'jouer', label: 'Jouer', subtitle: `${GAME_MODES.length} modes de jeu`, href: '/jeux', color: 'blue',
      preview: preview('Jouer', 'Choisis ton mode', playStats, 'Jouer', GAME_MODES.map(m => m.title)),
    },
    {
      id: 'defi', label: 'Défi du jour', subtitle: '1 signe, tout le monde joue le même', href: '/jeux/defi', color: 'magenta',
      preview: preview('Défi du jour', dailyTitle(data.daily), dailyStats, data.daily?.alreadyPlayed ? 'Voir' : 'Jouer'),
    },
    {
      id: 'classement', label: 'Classement', subtitle: rankSubtitle(data), href: '/jeux/classement', color: 'night',
      preview: preview('Classement', 'Top 3', top3.length > 0 ? top3 : [{ label: 'Joueurs', value: '—' }], 'Voir'),
    },
  ];
}
