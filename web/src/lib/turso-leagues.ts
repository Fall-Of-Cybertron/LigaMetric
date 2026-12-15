import type { LeagueConfig } from '@/lib/leagues';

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
  homeName: string;
  homeLogo: string;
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
  homeName: string;
  homeLogo: string;
  awayName: string;
  awayLogo: string;
  state: string;
  homeScore: number | null;
  awayScore: number | null;
}

export interface MultiLeagueTopScorer {
  playerName: string;
  teamName: string;
  teamLogo: string;
  goals: number;
  assists: number;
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
  standings: MultiLeagueStandingRow[];
  recentMatches: MultiLeagueRecentMatch[];
  upcomingMatches: MultiLeagueUpcomingMatch[];
  topScorers: MultiLeagueTopScorer[];
  highlights: MultiLeagueHighlight[];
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

export async function getLeagueSummaryFromTurso(slug: string): Promise<MultiLeagueSummary | null> {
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
              args: [{ type: 'text', value: `league:${slug}:summary` }],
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
    return JSON.parse(rawJson) as MultiLeagueSummary;
  } catch {
    return null;
  }
}
