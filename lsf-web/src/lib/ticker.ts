import type { BadgeDto } from '@/lib/api/badges';
import type { GlobalLeaderboardEntry } from '@/lib/api/scores';
import type { DailyQuest } from '@/lib/types';

export interface TickerData {
  username: string | null;
  signCount: number | null;
  daily: { alreadyPlayed: boolean; wasCorrect: boolean | null } | null;
  leaderboard: GlobalLeaderboardEntry[];
  quests: DailyQuest[] | null;
  dueCount: number | null;
  badges: BadgeDto[] | null;
}

const fr = (n: number) => n.toLocaleString('fr-FR');
const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);

// Le mot du défi n'apparaît jamais : le bandeau donnerait la réponse
function dailyItem(daily: TickerData['daily']) {
  if (!daily) return null;
  if (!daily.alreadyPlayed) return "Défi du jour : un nouveau signe t'attend";
  return daily.wasCorrect ? 'Défi du jour réussi, reviens demain' : 'Défi du jour raté, retente ta chance demain';
}

function rankItems(data: TickerData) {
  const me = data.leaderboard.find(e => e.username === data.username);
  if (!me) return [];
  if (me.rank === 1) return ['Tu es en tête du classement'];
  const leader = data.leaderboard[0];
  return [`Tu es ${me.rank}e au classement`, `En tête : ${leader.username} avec ${fr(leader.totalScore)} points`];
}

function questItems(quests: DailyQuest[] | null) {
  if (!quests || quests.length === 0) return [];
  const done = quests.filter(q => q.isCompleted).length;
  const items = [`Quêtes du jour : ${done} sur ${quests.length} ${plural(done, 'terminée', 'terminées')}`];
  const current = quests.find(q => !q.isCompleted);
  if (current) items.push(`Quête en cours : ${current.label} (${current.currentValue} / ${current.targetValue})`);
  return items;
}

function dueItem(dueCount: number | null) {
  if (dueCount === null) return null;
  if (dueCount === 0) return 'Aucun signe à réviser';
  return `${fr(dueCount)} ${plural(dueCount, 'signe', 'signes')} à réviser`;
}

function badgeItem(badges: BadgeDto[] | null) {
  const next = badges?.find(b => !b.earned);
  return next ? `Prochain badge : ${next.title}, ${next.description}` : null;
}

export function buildTickerItems(data: TickerData): string[] {
  const signs = data.signCount === null ? null : `${fr(data.signCount)} ${plural(data.signCount, 'signe', 'signes')} dans le dictionnaire`;
  const items = [dailyItem(data.daily)];

  if (data.username) {
    items.push(...rankItems(data), ...questItems(data.quests), dueItem(data.dueCount), badgeItem(data.badges), signs);
  } else {
    items.push(signs, 'Crée ton compte pour suivre ta progression');
  }

  return items.filter((i): i is string => i !== null);
}

// Pas de bandeau pendant une partie ni sur les écrans de connexion : il détournerait l'attention du signe
export function showTicker(pathname: string) {
  if (pathname === '/login' || pathname === '/register') return false;
  if (pathname === '/jeux/defi' || pathname === '/jeux/srs') return false;
  return !/^\/jeux\/[^/]+\/[^/]+/.test(pathname);
}
