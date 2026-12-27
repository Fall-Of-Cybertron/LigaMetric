import type { LeagueConfig } from '@/lib/leagues';
import type {
  BoxScoreEntry,
  HighlightClip,
  MatchInitialLineup,
  MatchStatItem,
  ShotEvent,
} from '@/types/football';

export interface MultiLeagueMatchEvent {
  id: string;
  minute: number;
  addedTime?: number;
  type: 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'var';
  clubId: string;
  playerId: string;
  playerName: string;
  secondaryPlayerId?: string;
  secondaryPlayerName?: string;
  description?: string;
}

export interface MultiLeagueStandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  teamLogo: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: string[];
}

export interface MultiLeagueMatchGoal {
  playerName: string;
  minute: string;
  teamName: string;
}

export interface MultiLeagueRecentMatch {
  id: number;
  round: number;
  date: string;
  kickoffTime: string;
  homeTeamId?: string;
  homeName: string;
  homeLogo: string;
  awayTeamId?: string;
  awayName: string;
  awayLogo: string;
  homeScore: number;
  awayScore: number;
  hasDetails: boolean;
  highlightUrl: string | null;
  goalScorers: MultiLeagueMatchGoal[];
}

export interface MultiLeagueUpcomingMatch {
  id: number;
  round: number;
  date: string;
  kickoffTime: string;
  homeTeamId?: string;
  homeName: string;
  homeLogo: string;
  awayTeamId?: string;
  awayName: string;
  awayLogo: string;
  state: string;
  homeScore: number | null;
  awayScore: number | null;
}

export interface MultiLeagueLeader {
  playerId?: string;
  playerName: string;
  shirtNumber?: number;
  photoUrl?: string;
  teamId?: string;
  teamName: string;
  teamLogo: string;
  positionMain?: string;
  positionGroup?: string;
  games?: number;
  goals: number;
  assists: number;
  xG?: number;
  xA?: number;
  avgRating?: number;
  currentMarketValueEur?: number;
}

export interface MultiLeagueValuedPlayer {
  playerId: string;
  playerName: string;
  shirtNumber?: number;
  photoUrl?: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  positionMain: string;
  positionGroup: string;
  age: number;
  injuryRisk: 'Düşük' | 'Orta' | 'Yüksek' | 'Kritik';
  avgRating: number;
  peakMarketValueEur: number;
  currentMarketValueEur: number;
  goals: number;
  assists: number;
  games: number;
  xG?: number;
}

export interface MultiLeaguePerformer {
  playerId: string;
  playerName: string;
  shirtNumber?: number;
  photoUrl?: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  positionMain: string;
  positionGroup: string;
  games: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  xG: number;
  xA: number;
  avgRating: number;
}

export interface MultiLeagueTotwSlot {
  playerId: string;
  name: string;
  shirtNumber: number;
  photoUrl?: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  positionMain: string;
  positionGroup: 'GK' | 'DF' | 'MF' | 'FW';
  weekRating: number;
  weekGoals: number;
  weekAssists: number;
  matchId: string;
  scoreLabel: string;
}

export interface MultiLeagueTotwData {
  formation: string;
  gk: MultiLeagueTotwSlot[];
  df: MultiLeagueTotwSlot[];
  mf: MultiLeagueTotwSlot[];
  fw: MultiLeagueTotwSlot[];
}

export interface MultiLeagueHighlight {
  matchId: string;
  title: string;
  url: string;
  embedUrl: string;
  imgUrl: string;
}

export interface MultiLeagueSummary {
  league: LeagueConfig;
  updatedAtTsi: string;
  updatedAtIso: string;
  currentRound: number;
  totalMatches: number;
  finishedMatches: number;
  detailedMatches: number;
  syncPercent: number;
  playersCount?: number;
  profiledPlayersCount?: number;
  totalLeagueValueEur?: number;
  standings: MultiLeagueStandingRow[];
  recentMatches: MultiLeagueRecentMatch[];
  upcomingMatches: MultiLeagueUpcomingMatch[];
  topScorers: MultiLeagueLeader[];
  topAssisters?: MultiLeagueLeader[];
  topRated?: MultiLeagueLeader[];
  topValued?: MultiLeagueValuedPlayer[];
  topPerformers?: MultiLeaguePerformer[];
  totwByRound?: Record<string, MultiLeagueTotwData>;
  highlights: MultiLeagueHighlight[];
}

export interface MultiLeagueMatchDetail {
  id: string;
  round: number;
  season: string;
  date: string;
  kickoffTime: string;
  venue: string;
  attendance: number;
  referee: string;
  forecast: string;
  homeClubId: string;
  homeClubName: string;
  homeLogo: string;
  awayClubId: string;
  awayClubName: string;
  awayLogo: string;
  homeScore: number;
  awayScore: number;
  halfTimeScore: string;
  stats: MatchStatItem[];
  initialLineup: MatchInitialLineup;
  boxScore: BoxScoreEntry[];
  events: MultiLeagueMatchEvent[];
  shots: ShotEvent[];
  highlightEmbedUrl: string;
  highlightImgUrl?: string;
  highlightClips?: HighlightClip[];
}

export interface MultiLeagueClubSquadMember {
  playerId: string;
  name: string;
  fullName: string;
  shirtNumber: number;
  photoUrl?: string;
  age?: number;
  currentMarketValueEur?: number;
  positionMain: string;
  positionGroup: 'GK' | 'DF' | 'MF' | 'FW';
  gamesPlayed: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  avgRating: number;
}

export interface MultiLeagueClubMatch {
  id: string;
  round: number;
  date: string;
  kickoffTime: string;
  isHome: boolean;
  opponentId: string;
  opponentName: string;
  opponentLogo: string;
  homeScore: number;
  awayScore: number;
  result: 'W' | 'D' | 'L';
  hasDetails: boolean;
}

export interface MultiLeagueClubDetail {
  teamId: string;
  teamName: string;
  teamLogo: string;
  rank: number;
  points: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  form: string[];
  totalMarketValueEur?: number;
  squad: MultiLeagueClubSquadMember[];
  matches: MultiLeagueClubMatch[];
}

export interface MultiLeaguePlayerMatchLog {
  matchId: string;
  round: number;
  date: string;
  opponentId: string;
  opponentName: string;
  opponentLogo: string;
  isHome: boolean;
  score: string;
  minutesPlayed: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  matchRating: number;
}

export interface MultiLeaguePlayerTransfer {
  season: string;
  transferDate: string;
  fromClubId?: string;
  from: string;
  toClubId?: string;
  to: string;
  fee: string;
  feeEur?: number;
  marketValue?: number;
  type: string;
}

export interface MultiLeagueMarketValuePoint {
  recordedDate: string;
  value: number;
  clubId?: string;
  club: string;
  age?: number;
}

export interface MultiLeaguePlayerDetail {
  playerId: string;
  name: string;
  fullName: string;
  shirtNumber: number;
  photoUrl?: string;
  age?: number;
  birthDate?: string;
  citizenship?: string;
  height?: number;
  foot?: string;
  contractExpiry?: string;
  currentMarketValueEur?: number;
  peakMarketValueEur?: number;
  injuryRisk?: 'Düşük' | 'Orta' | 'Yüksek' | 'Kritik';
  teamId: string;
  teamName: string;
  teamLogo: string;
  positionMain: string;
  positionGroup: 'GK' | 'DF' | 'MF' | 'FW';
  gamesPlayed: number;
  minutesPlayed: number;
  goals: number;
  assists: number;
  xG?: number;
  xA?: number;
  shots?: number;
  yellowCards: number;
  redCards: number;
  avgRating: number;
  marketValueHistory?: MultiLeagueMarketValuePoint[];
  transfers?: MultiLeaguePlayerTransfer[];
  matchLog: MultiLeaguePlayerMatchLog[];
}

function getTursoCreds(): { url: string; token: string } | null {
  const rawUrl = (process.env.TURSO_DATABASE_URL || '').trim();
  const token = (process.env.TURSO_AUTH_TOKEN || '').trim();
  if (!rawUrl || !token) return null;
  const httpUrl = rawUrl.startsWith('libsql://')
    ? `https://${rawUrl.slice('libsql://'.length)}`
    : rawUrl;
  return { url: `${httpUrl.replace(/\/+$/, '')}/v2/pipeline`, token };
}

async function fetchGoldDataset<T>(datasetKey: string): Promise<T | null> {
  const creds = getTursoCreds();
  if (!creds) return null;

  try {
    const resp = await fetch(creds.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            type: 'execute',
            stmt: {
              sql: 'SELECT payload_json FROM gold_datasets WHERE dataset_key = ?',
              args: [{ type: 'text', value: datasetKey }],
            },
          },
          { type: 'close' },
        ],
      }),
      next: { revalidate: 300 },
    });

    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      results?: Array<{
        type?: string;
        response?: { result?: { rows?: Array<Array<{ value?: string }>> } };
      }>;
    };
    const rawJson = data?.results?.[0]?.response?.result?.rows?.[0]?.[0]?.value;
    if (!rawJson) return null;
    return JSON.parse(rawJson) as T;
  } catch {
    return null;
  }
}

export async function getLeagueSummaryFromTurso(slug: string): Promise<MultiLeagueSummary | null> {
  return fetchGoldDataset<MultiLeagueSummary>(`league:${slug}:summary`);
}

export async function getLeagueMatchFromTurso(
  slug: string,
  matchId: string
): Promise<MultiLeagueMatchDetail | null> {
  return fetchGoldDataset<MultiLeagueMatchDetail>(`league:${slug}:match:${matchId}`);
}

export async function getLeagueClubsFromTurso(
  slug: string
): Promise<Record<string, MultiLeagueClubDetail> | null> {
  return fetchGoldDataset<Record<string, MultiLeagueClubDetail>>(`league:${slug}:clubs`);
}

export async function getLeaguePlayersFromTurso(
  slug: string
): Promise<Record<string, MultiLeaguePlayerDetail> | null> {
  return fetchGoldDataset<Record<string, MultiLeaguePlayerDetail>>(`league:${slug}:players`);
}
