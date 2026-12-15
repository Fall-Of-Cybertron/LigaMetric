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
  slotRole?: string;
  round?: number;
  matchId?: string;
  opponentName?: string;
  scoreLabel?: string;
}

export interface TotwResult {
  formation: string;
  gk: TotwPlayerSlot[];
  df: TotwPlayerSlot[];
  mf: TotwPlayerSlot[];
  fw: TotwPlayerSlot[];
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

type SpecificRole = 'GK' | 'LB' | 'CB' | 'RB' | 'LM' | 'CM' | 'RM' | 'LW' | 'ST' | 'RW';

type SlotRequirement =
  | 'GK'
  | 'LB'
  | 'CB'
  | 'RB'
  | 'LW'
  | 'ST'
  | 'RW'
  | 'CM_ANY'
  | 'LEFT_WIDE'
  | 'RIGHT_WIDE'
  | 'LEFT_WIDE_OR_MF'
  | 'RIGHT_WIDE_OR_MF';

interface FormationSpec {
  name: string;
  df: SlotRequirement[];
  mf: SlotRequirement[];
  fw: SlotRequirement[];
}

const TOTW_FORMATIONS: FormationSpec[] = [
  {
    name: '4-3-3',
    df: ['LB', 'CB', 'CB', 'RB'],
    mf: ['CM_ANY', 'CM_ANY', 'CM_ANY'],
    fw: ['LW', 'ST', 'RW'],
  },
  {
    name: '4-4-2',
    df: ['LB', 'CB', 'CB', 'RB'],
    mf: ['LEFT_WIDE', 'CM_ANY', 'CM_ANY', 'RIGHT_WIDE'],
    fw: ['ST', 'ST'],
  },
  {
    name: '3-4-3',
    df: ['CB', 'CB', 'CB'],
    mf: ['LEFT_WIDE_OR_MF', 'CM_ANY', 'CM_ANY', 'RIGHT_WIDE_OR_MF'],
    fw: ['LW', 'ST', 'RW'],
  },
  {
    name: '3-5-2',
    df: ['CB', 'CB', 'CB'],
    mf: ['LEFT_WIDE_OR_MF', 'CM_ANY', 'CM_ANY', 'CM_ANY', 'RIGHT_WIDE_OR_MF'],
    fw: ['ST', 'ST'],
  },
  {
    name: '4-5-1',
    df: ['LB', 'CB', 'CB', 'RB'],
    mf: ['LEFT_WIDE_OR_MF', 'CM_ANY', 'CM_ANY', 'CM_ANY', 'RIGHT_WIDE_OR_MF'],
    fw: ['ST'],
  },
];

const SECONDARY_ROLE_MAP: Record<string, SpecificRole> = {
  Kaleci: 'GK',
  'Sol Bek': 'LB',
  'Sağ Bek': 'RB',
  Stoper: 'CB',
  'Sol Orta Saha': 'LM',
  'Sağ Orta Saha': 'RM',
  'Merkez Orta Saha': 'CM',
  'Ön Libero': 'CM',
  'On Numara': 'CM',
  'Orta Saha': 'CM',
  'Sol Kanat': 'LW',
  'Sağ Kanat': 'RW',
  Santrafor: 'ST',
  'İkinci Forvet': 'ST',
  Forvet: 'ST',
};

function classifyPlayerRoles(player: Player): {
  primary: SpecificRole;
  secondary: Set<SpecificRole>;
} {
  const secondary = new Set<SpecificRole>();
  for (const s of player.positionSecondary ?? []) {
    const mapped = SECONDARY_ROLE_MAP[s.trim()];
    if (mapped) secondary.add(mapped);
  }

  const main = (player.positionMain || '').trim();
  let primary: SpecificRole;
  if (player.positionGroup === 'GK' || main === 'Kaleci') {
    primary = 'GK';
  } else if (
    main === 'Sol Bek' ||
    (main === 'Defans' && secondary.has('LB') && !secondary.has('CB') && !secondary.has('RB'))
  ) {
    primary = 'LB';
  } else if (
    main === 'Sağ Bek' ||
    (main === 'Defans' && secondary.has('RB') && !secondary.has('CB') && !secondary.has('LB'))
  ) {
    primary = 'RB';
  } else if (main === 'Stoper' || main === 'Defans' || player.positionGroup === 'DF') {
    primary = 'CB';
  } else if (
    main === 'Sol Kanat' ||
    (main === 'Forvet' && secondary.has('LW') && !secondary.has('ST') && !secondary.has('RW'))
  ) {
    primary = 'LW';
  } else if (
    main === 'Sağ Kanat' ||
    (main === 'Forvet' && secondary.has('RW') && !secondary.has('ST') && !secondary.has('LW'))
  ) {
    primary = 'RW';
  } else if (main === 'Santrafor' || main === 'Forvet' || player.positionGroup === 'FW') {
    primary = 'ST';
  } else if (main === 'Sol Orta Saha') {
    primary = 'LM';
  } else if (main === 'Sağ Orta Saha') {
    primary = 'RM';
  } else {
    primary = 'CM';
  }

  return { primary, secondary };
}

function getSlotPenalty(
  roles: { primary: SpecificRole; secondary: Set<SpecificRole> },
  req: SlotRequirement
): number | null {
  const { primary, secondary } = roles;
  switch (req) {
    case 'GK':
      return primary === 'GK' ? 0 : null;
    case 'LB':
      if (primary === 'LB') return 0;
      if (secondary.has('LB')) return 0.45;
      return null;
    case 'RB':
      if (primary === 'RB') return 0;
      if (secondary.has('RB')) return 0.45;
      return null;
    case 'CB':
      if (primary === 'CB') return 0;
      if (secondary.has('CB')) return 0.45;
      return null;
    case 'LW':
      if (primary === 'LW') return 0;
      if (primary === 'LM') return 0.05;
      if (secondary.has('LW') || secondary.has('LM')) return 0.45;
      return null;
    case 'RW':
      if (primary === 'RW') return 0;
      if (primary === 'RM') return 0.05;
      if (secondary.has('RW') || secondary.has('RM')) return 0.45;
      return null;
    case 'ST':
      if (primary === 'ST') return 0;
      if (secondary.has('ST')) return 0.45;
      return null;
    case 'CM_ANY':
      if (primary === 'CM') return 0;
      if (primary === 'LM' || primary === 'RM') return 0.05;
      if (secondary.has('CM')) return 0.45;
      return null;
    case 'LEFT_WIDE':
      if (primary === 'LM' || primary === 'LW') return 0;
      if (secondary.has('LM') || secondary.has('LW')) return 0.25;
      if (primary === 'CM' || primary === 'RM') return 0.45;
      return null;
    case 'RIGHT_WIDE':
      if (primary === 'RM' || primary === 'RW') return 0;
      if (secondary.has('RM') || secondary.has('RW')) return 0.25;
      if (primary === 'CM' || primary === 'LM') return 0.45;
      return null;
    case 'LEFT_WIDE_OR_MF':
      if (primary === 'LM' || primary === 'LW') return 0;
      if (primary === 'CM' || primary === 'RM') return 0.1;
      if (secondary.has('LM') || secondary.has('LW')) return 0.25;
      return null;
    case 'RIGHT_WIDE_OR_MF':
      if (primary === 'RM' || primary === 'RW') return 0;
      if (primary === 'CM' || primary === 'LM') return 0.1;
      if (secondary.has('RM') || secondary.has('RW')) return 0.25;
      return null;
  }
}

const SLOT_PRIORITY: Record<SlotRequirement, number> = {
  GK: 0,
  LB: 1,
  RB: 2,
  LW: 3,
  RW: 4,
  ST: 5,
  CB: 6,
  LEFT_WIDE: 7,
  RIGHT_WIDE: 8,
  LEFT_WIDE_OR_MF: 9,
  RIGHT_WIDE_OR_MF: 10,
  CM_ANY: 11,
};

function leftFootBiasScore(player: Player): number {
  let score = player.foot === 'Sol' ? 2 : player.foot === 'Çift' ? 0.5 : 0;
  const sec = player.positionSecondary ?? [];
  if (sec.includes('Sol Bek') || sec.includes('Sol Kanat') || sec.includes('Sol Orta Saha')) {
    score += 0.5;
  }
  if (sec.includes('Sağ Bek') || sec.includes('Sağ Kanat') || sec.includes('Sağ Orta Saha')) {
    score -= 0.5;
  }
  return score;
}

function orderDefenseLine(dfSlots: TotwPlayerSlot[], specDf: SlotRequirement[]): TotwPlayerSlot[] {
  if (specDf.length === 4) {
    // [LB, LCB, RCB, RB]
    const lb = dfSlots[0];
    const rb = dfSlots[3];
    const cbs = [dfSlots[1], dfSlots[2]].sort(
      (a, b) => leftFootBiasScore(b.player) - leftFootBiasScore(a.player) || b.weekRating - a.weekRating
    );
    return [
      { ...lb, slotRole: 'LB' },
      { ...cbs[0], slotRole: 'LCB' },
      { ...cbs[1], slotRole: 'RCB' },
      { ...rb, slotRole: 'RB' },
    ];
  }
  // 3-back: [LCB, CB, RCB]
  const cbs = [...dfSlots];
  let lcbIdx = 0;
  let bestL = -Infinity;
  for (let i = 0; i < cbs.length; i++) {
    const s = leftFootBiasScore(cbs[i].player);
    if (s > bestL) {
      bestL = s;
      lcbIdx = i;
    }
  }
  const lcb = cbs.splice(lcbIdx, 1)[0];
  let rcbIdx = 0;
  let worstL = Infinity;
  for (let i = 0; i < cbs.length; i++) {
    const s = leftFootBiasScore(cbs[i].player);
    if (s < worstL) {
      worstL = s;
      rcbIdx = i;
    }
  }
  const rcb = cbs.splice(rcbIdx, 1)[0];
  const midCb = cbs[0];
  return [
    { ...lcb, slotRole: 'LCB' },
    { ...midCb, slotRole: 'CB' },
    { ...rcb, slotRole: 'RCB' },
  ];
}

function orderMidfieldLine(mfSlots: TotwPlayerSlot[]): TotwPlayerSlot[] {
  if (mfSlots.length === 3) {
    const sorted = [...mfSlots].sort(
      (a, b) => leftFootBiasScore(b.player) - leftFootBiasScore(a.player) || b.weekRating - a.weekRating
    );
    const left = sorted[0];
    const right = sorted[2];
    const center = sorted[1];
    return [
      { ...left, slotRole: 'LCM' },
      { ...center, slotRole: 'CM' },
      { ...right, slotRole: 'RCM' },
    ];
  }
  // 4-mid or 5-mid: outer slots are already [0]=LEFT_WIDE* and [last]=RIGHT_WIDE*
  const leftWide = { ...mfSlots[0], slotRole: 'LM' };
  const rightWide = { ...mfSlots[mfSlots.length - 1], slotRole: 'RM' };
  const inner = mfSlots.slice(1, -1).sort(
    (a, b) => leftFootBiasScore(b.player) - leftFootBiasScore(a.player) || b.weekRating - a.weekRating
  );
  const innerLabels = inner.length === 2 ? ['LCM', 'RCM'] : ['LCM', 'CM', 'RCM'];
  return [
    leftWide,
    ...inner.map((slot, idx) => ({ ...slot, slotRole: innerLabels[idx] || 'CM' })),
    rightWide,
  ];
}

function orderAttackLine(fwSlots: TotwPlayerSlot[], specFw: SlotRequirement[]): TotwPlayerSlot[] {
  if (specFw.length === 3) {
    return [
      { ...fwSlots[0], slotRole: 'LW' },
      { ...fwSlots[1], slotRole: 'ST' },
      { ...fwSlots[2], slotRole: 'RW' },
    ];
  }
  if (specFw.length === 2) {
    const sorted = [...fwSlots].sort(
      (a, b) => leftFootBiasScore(b.player) - leftFootBiasScore(a.player) || b.weekRating - a.weekRating
    );
    return [
      { ...sorted[0], slotRole: 'LST' },
      { ...sorted[1], slotRole: 'RST' },
    ];
  }
  return [{ ...fwSlots[0], slotRole: 'ST' }];
}

function evaluateFormation(
  spec: FormationSpec,
  candidates: Array<{ slot: TotwPlayerSlot; roles: { primary: SpecificRole; secondary: Set<SpecificRole> } }>,
  maxPerClub: number
): { result: TotwResult; score: number } | null {
  type IndexedSlot = {
    line: 'gk' | 'df' | 'mf' | 'fw';
    idx: number;
    req: SlotRequirement;
  };
  const allSlots: IndexedSlot[] = [
    { line: 'gk', idx: 0, req: 'GK' },
    ...spec.df.map((req, idx) => ({ line: 'df' as const, idx, req })),
    ...spec.mf.map((req, idx) => ({ line: 'mf' as const, idx, req })),
    ...spec.fw.map((req, idx) => ({ line: 'fw' as const, idx, req })),
  ];

  const order = [...allSlots].sort((a, b) => SLOT_PRIORITY[a.req] - SLOT_PRIORITY[b.req]);
  const assigned: Record<'gk' | 'df' | 'mf' | 'fw', Array<TotwPlayerSlot | null>> = {
    gk: [null],
    df: new Array(spec.df.length).fill(null),
    mf: new Array(spec.mf.length).fill(null),
    fw: new Array(spec.fw.length).fill(null),
  };
  const usedIds = new Set<string>();
  const clubCounts = new Map<string, number>();
  let totalScore = 0;

  const fillPass = (maxPenalty: number, clubLimit: number | null, allowEmergency: boolean) => {
    for (const target of order) {
      if (assigned[target.line][target.idx] !== null) continue;
      let bestIdx = -1;
      let bestEffective = -Infinity;

      for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        if (usedIds.has(cand.slot.player.id)) continue;
        const cid = cand.slot.player.clubId;
        if (clubLimit !== null && (clubCounts.get(cid) ?? 0) >= clubLimit) continue;

        let penalty = getSlotPenalty(cand.roles, target.req);
        if (penalty === null) {
          if (!allowEmergency) continue;
          const expectedGrp =
            target.line === 'gk'
              ? 'GK'
              : target.line === 'df'
                ? 'DF'
                : target.line === 'mf'
                  ? 'MF'
                  : 'FW';
          if (cand.slot.player.positionGroup !== expectedGrp) continue;
          penalty = 1.25;
        }
        if (penalty > maxPenalty && !allowEmergency) continue;

        const effective = cand.slot.weekRating - penalty;
        if (effective > bestEffective) {
          bestEffective = effective;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        const chosen = candidates[bestIdx];
        usedIds.add(chosen.slot.player.id);
        clubCounts.set(chosen.slot.player.clubId, (clubCounts.get(chosen.slot.player.clubId) ?? 0) + 1);
        assigned[target.line][target.idx] = chosen.slot;
        totalScore += bestEffective;
      }
    }
  };

  fillPass(0.12, maxPerClub, false);
  fillPass(0.5, maxPerClub, false);
  fillPass(0.5, null, false);
  fillPass(1.5, null, true);

  if (
    assigned.gk.some((s) => !s) ||
    assigned.df.some((s) => !s) ||
    assigned.mf.some((s) => !s) ||
    assigned.fw.some((s) => !s)
  ) {
    return null;
  }

  const gk = [{ ...(assigned.gk[0] as TotwPlayerSlot), slotRole: 'GK' }];
  const df = orderDefenseLine(assigned.df as TotwPlayerSlot[], spec.df);
  const mf = orderMidfieldLine(assigned.mf as TotwPlayerSlot[]);
  const fw = orderAttackLine(assigned.fw as TotwPlayerSlot[], spec.fw);

  return {
    result: { formation: spec.name, gk, df, mf, fw },
    score: totalScore,
  };
}

function pickBestFormation(candidates: TotwPlayerSlot[], maxPerClub: number): TotwResult {
  const enriched = candidates.map((slot) => ({
    slot,
    roles: classifyPlayerRoles(slot.player),
  }));

  let best: { result: TotwResult; score: number } | null = null;
  for (const spec of TOTW_FORMATIONS) {
    const evaluated = evaluateFormation(spec, enriched, maxPerClub);
    if (!evaluated) continue;
    if (!best || evaluated.score > best.score + 0.001) {
      best = evaluated;
    }
  }

  if (best) return best.result;

  // Fallback safety if a sparse custom pool lacks exact line counts
  const pickByGroup = (grp: Player['positionGroup'], n: number) =>
    candidates.filter((s) => s.player.positionGroup === grp).slice(0, n);
  return {
    formation: '4-3-3',
    gk: pickByGroup('GK', 1),
    df: pickByGroup('DF', 4),
    mf: pickByGroup('MF', 3),
    fw: pickByGroup('FW', 3),
  };
}

/**
 * Hafta bazlı (veya 'SEASON' modunda sezon geneli) en uygun dizilişli ve gerçek mevkili Altın 11'i döndürür.
 */
export function getTeamOfTheWeek(round: number | 'SEASON'): TotwResult {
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
    return pickBestFormation(candidates, 4);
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
  return pickBestFormation(candidates, 4);
}

/**
 * Returns top-rated XI from the default completed round.
 */
export function getGoldenEleven(): Player[] {
  const { gk, df, mf, fw } = getTeamOfTheWeek(getDefaultTotwRound());
  return [...gk, ...df, ...mf, ...fw].map((s) => s.player);
}
