import standingsJson from '@/data/standings.json';
import clubsJson from '@/data/clubs.json';
import playersJson from '@/data/players.json';
import matchesJson from '@/data/matches.json';
import syncStatusJson from '@/data/sync-status.json';
import type { Club, Match, Player, StandingsData, StandingRow, SyncStatusData } from '@/types/football';

export const standingsData = standingsJson as unknown as StandingsData;
export const allClubs = clubsJson as unknown as Club[];
export const allPlayers = playersJson as unknown as Player[];
export const allMatches = matchesJson as unknown as Match[];
export const syncStatusData = syncStatusJson as unknown as SyncStatusData;

export const superLigClubs = allClubs.filter((c) => c.isSuperLig);

const clubMap = new Map<string, Club>(allClubs.map((c) => [c.id, c]));
const playerMap = new Map<string, Player>(allPlayers.map((p) => [p.id, p]));
const matchMap = new Map<string, Match>(allMatches.map((m) => [m.id, m]));
const standingMap = new Map<string, StandingRow>(standingsData.standings.map((s) => [s.clubId, s]));

export function getClubById(id: string): Club | undefined {
  return clubMap.get(id);
}

export function getPlayerById(id: string): Player | undefined {
  return playerMap.get(id);
}

export function getMatchById(id: string): Match | undefined {
  return matchMap.get(id);
}

export function getStandingByClubId(clubId: string): StandingRow | undefined {
  return standingMap.get(clubId);
}

export function getPlayersByClubId(clubId: string): Player[] {
  return allPlayers.filter((p) => p.clubId === clubId);
}

export function getMatchesByClubId(clubId: string): Match[] {
  return allMatches
    .filter((m) => m.homeClubId === clubId || m.awayClubId === clubId)
    .sort((a, b) => b.round - a.round);
}

export interface TotwPlayerSlot {
  player: Player;
  weekRating: number;
  weekGoals: number;
  weekAssists: number;
  round?: number;
  matchId?: string;
  opponentName?: string;
  scoreLabel?: string;
}

export function getCompletedRoundsForTotw(): number[] {
  const counts = new Map<number, number>();
  for (const m of allMatches) {
    if (m.boxScore.length > 0) {
      counts.set(m.round, (counts.get(m.round) ?? 0) + 1);
    }
  }
  return Array.from(counts.keys()).sort((a, b) => b - a);
}

export function getDefaultTotwRound(): number {
  const counts = new Map<number, number>();
  for (const m of allMatches) {
    if (m.boxScore.length > 0) {
      counts.set(m.round, (counts.get(m.round) ?? 0) + 1);
    }
  }
  const rounds = Array.from(counts.keys()).sort((a, b) => b - a);
  const fullRound = rounds.find((r) => (counts.get(r) ?? 0) >= 4);
  return fullRound ?? rounds[0] ?? standingsData.currentRound;
}

function pickFormationSlots(
  candidates: TotwPlayerSlot[],
  maxPerClub: number | null
): { gk: TotwPlayerSlot[]; df: TotwPlayerSlot[]; mf: TotwPlayerSlot[]; fw: TotwPlayerSlot[] } {
  const quotas: Record<'GK' | 'DF' | 'MF' | 'FW', number> = { GK: 1, DF: 4, MF: 3, FW: 3 };
  const picked: Record<'GK' | 'DF' | 'MF' | 'FW', TotwPlayerSlot[]> = {
    GK: [],
    DF: [],
    MF: [],
    FW: [],
  };
  const usedIds = new Set<string>();
  const clubCounts = new Map<string, number>();

  const tryPass = (clubLimit: number | null) => {
    for (const slot of candidates) {
      const grp = slot.player.positionGroup;
      if (picked[grp].length >= quotas[grp]) continue;
      if (usedIds.has(slot.player.id)) continue;
      const cid = slot.player.clubId;
      if (clubLimit !== null && (clubCounts.get(cid) ?? 0) >= clubLimit) continue;
      usedIds.add(slot.player.id);
      clubCounts.set(cid, (clubCounts.get(cid) ?? 0) + 1);
      picked[grp].push(slot);
    }
  };

  tryPass(maxPerClub);
  tryPass(null);
  return { gk: picked.GK, df: picked.DF, mf: picked.MF, fw: picked.FW };
}

/**
 * Hafta bazlı (veya 'SEASON' modunda sezon geneli) Haftanın Altın 11'ini (4-3-3) döndürür.
 */
export function getTeamOfTheWeek(
  round: number | 'SEASON'
): { gk: TotwPlayerSlot[]; df: TotwPlayerSlot[]; mf: TotwPlayerSlot[]; fw: TotwPlayerSlot[] } {
  if (round === 'SEASON') {
    const minGames = Math.max(3, Math.floor(standingsData.currentRound * 0.35));
    const eligible = allPlayers.filter((p) => p.gamesPlayed >= minGames);
    const pool = eligible.length >= 11 ? eligible : allPlayers;
    const candidates: TotwPlayerSlot[] = [...pool]
      .sort(
        (a, b) =>
          b.avgMatchRating - a.avgMatchRating ||
          b.goals + b.assists - (a.goals + a.assists) ||
          b.gamesPlayed - a.gamesPlayed
      )
      .map((p) => ({
        player: p,
        weekRating: p.avgMatchRating,
        weekGoals: p.goals,
        weekAssists: p.assists,
      }));
    return pickFormationSlots(candidates, 4);
  }

  const roundMatches = allMatches.filter((m) => m.round === round && m.boxScore.length > 0);
  const byPlayer = new Map<string, TotwPlayerSlot>();

  for (const m of roundMatches) {
    for (const entry of m.boxScore) {
      if (entry.minutesPlayed < 20 && entry.goals === 0 && entry.assists === 0) continue;
      const player = getPlayerById(entry.playerId);
      if (!player) continue;
      const isHome = entry.clubId === m.homeClubId;
      const opponentName = isHome ? m.awayClubName : m.homeClubName;
      const scoreLabel = `${m.homeScore}-${m.awayScore}`;
      const existing = byPlayer.get(player.id);
      if (!existing || entry.matchRating > existing.weekRating) {
        byPlayer.set(player.id, {
          player,
          weekRating: entry.matchRating,
          weekGoals: entry.goals,
          weekAssists: entry.assists,
          round,
          matchId: m.id,
          opponentName,
          scoreLabel,
        });
      }
    }
  }

  const candidates = Array.from(byPlayer.values()).sort(
    (a, b) =>
      b.weekRating - a.weekRating ||
      b.weekGoals - a.weekGoals ||
      b.weekAssists - a.weekAssists ||
      b.player.avgMatchRating - a.player.avgMatchRating
  );
  return pickFormationSlots(candidates, 4);
}

/**
 * Returns top-rated XI (1 GK, 4 DF, 3 MF, 3 FW) from the default completed round.
 */
export function getGoldenEleven(): Player[] {
  const { gk, df, mf, fw } = getTeamOfTheWeek(getDefaultTotwRound());
  return [...gk, ...df, ...mf, ...fw].map((s) => s.player);
}
