import crypto from 'node:crypto';
import clubsJson from '@/data/clubs.json';
import standingsJson from '@/data/standings.json';
import syncStatusJson from '@/data/sync-status.json';
import type {
  Club,
  LiveSnapshot,
  StandingRow,
  StandingsData,
  SyncStatusData,
  SyncUpcomingKickoff,
} from '@/types/football';

const LEAGUE_ID = '173537';
const SEASON = process.env.SUPER_LIG_SEASON || '2026';
const HIGHLIGHTLY_BASE_URL = (
  process.env.HIGHLIGHTLY_BASE_URL || 'https://sports.highlightly.net/football'
).replace(/\/+$/, '');
const HIGHLIGHTLY_AUTH_MODE = (process.env.HIGHLIGHTLY_AUTH_MODE || 'x-rapidapi-key').toLowerCase();
const HIGHLIGHTLY_RAPIDAPI_HOST = process.env.HIGHLIGHTLY_RAPIDAPI_HOST || '';
const SAFE_LIMIT_PER_KEY = Number(process.env.SAFE_LIMIT_PER_KEY || '99');
const LIVE_COOLDOWN_SEC = 14 * 60; // 14 dk bekleme -> en fazla 15 dakikada bir yeniler

const CLUB_ALIASES: Record<string, string> = {
  galatasaray: 'galatasaray',
  fenerbahce: 'fenerbahce',
  besiktas: 'besiktas',
  trabzonspor: 'trabzonspor',
  samsunspor: 'samsunspor',
  eyupspor: 'eyupspor',
  goztepe: 'goztepe',
  basaksehir: 'basaksehir',
  'istanbul basaksehir': 'basaksehir',
  'rams basaksehir': 'basaksehir',
  kasimpasa: 'kasimpasa',
  sivasspor: 'sivasspor',
  konyaspor: 'konyaspor',
  rizespor: 'rizespor',
  'caykur rizespor': 'rizespor',
  antalyaspor: 'antalyaspor',
  gaziantep: 'gaziantep-fk',
  'gaziantep fk': 'gaziantep-fk',
  'gazisehir gaziantep': 'gaziantep-fk',
  alanyaspor: 'alanyaspor',
  kayserispor: 'kayserispor',
  bodrum: 'bodrum-fk',
  'bodrum fk': 'bodrum-fk',
  hatayspor: 'hatayspor',
  amed: 'amed',
  'amed sk': 'amed',
  kocaelispor: 'kocaelispor',
  'kocaelispor fk': 'kocaelispor',
  'yeni corumspor': 'corumspor',
  'corum fk': 'corumspor',
  'erzurum bb': 'erzurumspor',
  'erzurumspor fk': 'erzurumspor',
  genclerbirligi: 'genclerbirligi',
};

const ACTIVE_LIVE_STATES = new Set([
  'first half',
  '1st half',
  'half time',
  'halftime',
  'second half',
  '2nd half',
  'in progress',
  'live',
  'extra time',
  'penalties',
  'break time',
]);

function normalizeClubName(text: string): string {
  return text
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const clubsById = new Map<string, Club>((clubsJson as unknown as Club[]).map((c) => [c.id, c]));
const clubsByNorm = new Map<string, string>(
  (clubsJson as unknown as Club[]).map((c) => [normalizeClubName(c.name), c.id])
);
const staticStandings = standingsJson as unknown as StandingsData;
const staticSyncStatus = syncStatusJson as unknown as SyncStatusData;
const staticStandingsByClub = new Map<string, StandingRow>(
  staticStandings.standings.map((s) => [s.clubId, s])
);

function resolveClubId(rawName: string): string {
  const norm = normalizeClubName(rawName);
  if (CLUB_ALIASES[norm]) return CLUB_ALIASES[norm];
  if (clubsByNorm.has(norm)) return clubsByNorm.get(norm)!;
  for (const [k, cid] of Object.entries(CLUB_ALIASES)) {
    if (k && (norm.includes(k) || k.includes(norm))) return cid;
  }
  return norm.replace(/\s+/g, '-');
}

function formatTsiDateParts(rawUtc: string): { date: string; kickoffTime: string } {
  const d = new Date(rawUtc);
  if (Number.isNaN(d.getTime())) {
    return { date: rawUtc.slice(0, 10), kickoffTime: rawUtc.slice(11, 16) || '19:00' };
  }
  const tsi = new Date(d.getTime() + 3 * 3600 * 1000);
  const yyyy = tsi.getUTCFullYear();
  const mm = String(tsi.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(tsi.getUTCDate()).padStart(2, '0');
  const hh = String(tsi.getUTCHours()).padStart(2, '0');
  const mi = String(tsi.getUTCMinutes()).padStart(2, '0');
  return { date: `${yyyy}-${mm}-${dd}`, kickoffTime: `${hh}:${mi}` };
}

function formatNowTsi(): { updatedAtTsi: string; updatedAtIso: string; quotaDate: string } {
  const now = new Date();
  const tsi = new Date(now.getTime() + 3 * 3600 * 1000);
  const yyyy = tsi.getUTCFullYear();
  const mm = String(tsi.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(tsi.getUTCDate()).padStart(2, '0');
  const hh = String(tsi.getUTCHours()).padStart(2, '0');
  const mi = String(tsi.getUTCMinutes()).padStart(2, '0');
  const ss = String(tsi.getUTCSeconds()).padStart(2, '0');
  return {
    updatedAtTsi: `${dd}.${mm}.${yyyy} ${hh}:${mi} TSİ`,
    updatedAtIso: `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+03:00`,
    quotaDate: `${yyyy}-${mm}-${dd}`,
  };
}

function getTursoConfig(): { enabled: boolean; pipelineUrl: string; authToken: string } {
  let rawUrl = (process.env.TURSO_DATABASE_URL || '').trim();
  const authToken = (process.env.TURSO_AUTH_TOKEN || '').trim();
  if (!rawUrl || !authToken || rawUrl.startsWith('buraya_') || authToken.startsWith('buraya_')) {
    return { enabled: false, pipelineUrl: '', authToken: '' };
  }
  if (rawUrl.startsWith('libsql://')) {
    rawUrl = 'https://' + rawUrl.slice('libsql://'.length);
  }
  return {
    enabled: true,
    pipelineUrl: `${rawUrl.replace(/\/+$/, '')}/v2/pipeline`,
    authToken,
  };
}

async function tursoExecute(
  statements: Array<{ sql: string; args?: Array<string | number | null> }>
): Promise<Array<Array<Record<string, string | number | null>>>> {
  const cfg = getTursoConfig();
  if (!cfg.enabled) return [];

  const requests: Array<Record<string, unknown>> = statements.map((s) => ({
    type: 'execute',
    stmt: {
      sql: s.sql,
      ...(s.args
        ? {
            args: s.args.map((a) =>
              a === null
                ? { type: 'null' }
                : typeof a === 'number'
                  ? Number.isInteger(a)
                    ? { type: 'integer', value: String(a) }
                    : { type: 'float', value: a }
                  : { type: 'text', value: String(a) }
            ),
          }
        : {}),
    },
  }));
  requests.push({ type: 'close' });

  const resp = await fetch(cfg.pipelineUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.authToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests }),
    cache: 'no-store',
  });
  if (!resp.ok) {
    throw new Error(`Turso HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as {
    results?: Array<{
      type?: string;
      response?: {
        result?: {
          cols?: Array<{ name?: string }>;
          rows?: Array<Array<{ type?: string; value?: string | number | null }>>;
        };
      };
    }>;
  };

  const out: Array<Array<Record<string, string | number | null>>> = [];
  for (const item of data.results || []) {
    if (item.type !== 'ok') continue;
    const res = item.response?.result;
    if (!res) continue;
    const cols = (res.cols || []).map((c, idx) => c.name || `col_${idx}`);
    const rows = (res.rows || []).map((rawRow) => {
      const rowObj: Record<string, string | number | null> = {};
      rawRow.forEach((cell, idx) => {
        const key = cols[idx];
        if (!key) return;
        if (cell.type === 'null' || cell.value === undefined) rowObj[key] = null;
        else if (cell.type === 'integer') rowObj[key] = Number.parseInt(String(cell.value), 10);
        else if (cell.type === 'float') rowObj[key] = Number(cell.value);
        else rowObj[key] = String(cell.value);
      });
      return rowObj;
    });
    out.push(rows);
  }
  return out;
}

function collectApiKeys(): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const numbered: Array<[number, string]> = [];
  for (const [k, v] of Object.entries(process.env)) {
    const m = k.match(/^HIGHLIGHTLY_API_KEY_(\d+)$/);
    if (m && v && !v.startsWith('buraya_') && !v.startsWith('your_')) {
      numbered.push([Number(m[1]), v.trim()]);
    }
  }
  numbered.sort((a, b) => a[0] - b[0]);
  for (const [, val] of numbered) {
    if (!seen.has(val)) {
      seen.add(val);
      keys.push(val);
    }
  }
  const single = (process.env.HIGHLIGHTLY_API_KEY || '').trim();
  if (single && !single.startsWith('buraya_') && !seen.has(single)) {
    seen.add(single);
    keys.push(single);
  }
  const multi = (process.env.HIGHLIGHTLY_API_KEYS || '').trim();
  for (const part of multi.split(',')) {
    const clean = part.trim();
    if (clean && !clean.startsWith('buraya_') && !seen.has(clean)) {
      seen.add(clean);
      keys.push(clean);
    }
  }
  return keys;
}

function keyFingerprint(apiKey: string): string {
  const digest = crypto.createHash('sha256').update(apiKey, 'utf8').digest('hex').slice(0, 8);
  const tail = apiKey.length >= 4 ? apiKey.slice(-4) : '****';
  return `key_${digest} (***${tail})`;
}

async function fetchHighlightlyWithQuota(
  pathWithParams: string,
  keys: string[],
  quotaDate: string
): Promise<unknown | null> {
  const ledgerRows =
    (
      await tursoExecute([
        {
          sql: 'SELECT key_fingerprint, used_count, exhausted FROM quota_ledger WHERE quota_date = ?',
          args: [quotaDate],
        },
      ])
    )[0] || [];
  const usedByFp = new Map<string, { used: number; exhausted: boolean }>(
    ledgerRows.map((r) => [
      String(r.key_fingerprint),
      { used: Number(r.used_count || 0), exhausted: Boolean(r.exhausted) },
    ])
  );

  for (const apiKey of keys) {
    const fp = keyFingerprint(apiKey);
    const info = usedByFp.get(fp) || { used: 0, exhausted: false };
    if (info.exhausted || info.used >= SAFE_LIMIT_PER_KEY) continue;

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (HIGHLIGHTLY_AUTH_MODE === 'bearer') {
      headers.Authorization = `Bearer ${apiKey}`;
    } else if (HIGHLIGHTLY_AUTH_MODE === 'x-api-key') {
      headers['x-api-key'] = apiKey;
    } else {
      headers['x-rapidapi-key'] = apiKey;
      if (HIGHLIGHTLY_RAPIDAPI_HOST) {
        headers['x-rapidapi-host'] = HIGHLIGHTLY_RAPIDAPI_HOST;
      }
    }

    const resp = await fetch(`${HIGHLIGHTLY_BASE_URL}${pathWithParams}`, {
      headers,
      cache: 'no-store',
    });

    const ts = formatNowTsi().updatedAtIso;
    if (resp.status === 429) {
      await tursoExecute([
        {
          sql: `INSERT INTO quota_ledger (quota_date, key_fingerprint, used_count, exhausted, updated_at)
                VALUES (?, ?, ?, 1, ?)
                ON CONFLICT(quota_date, key_fingerprint) DO UPDATE SET
                  used_count = MAX(quota_ledger.used_count, excluded.used_count),
                  exhausted = 1,
                  updated_at = excluded.updated_at`,
          args: [quotaDate, fp, SAFE_LIMIT_PER_KEY, ts],
        },
      ]);
      continue;
    }

    await tursoExecute([
      {
        sql: `INSERT INTO quota_ledger (quota_date, key_fingerprint, used_count, exhausted, updated_at)
              VALUES (?, ?, ?, 0, ?)
              ON CONFLICT(quota_date, key_fingerprint) DO UPDATE SET
                used_count = MAX(quota_ledger.used_count, excluded.used_count),
                updated_at = excluded.updated_at`,
        args: [quotaDate, fp, info.used + 1, ts],
      },
    ]);

    if (!resp.ok) {
      throw new Error(`Highlightly HTTP ${resp.status} for ${pathWithParams}`);
    }
    return await resp.json();
  }

  return null;
}

function unwrapApiData(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Array<Record<string, unknown>> }).data;
  }
  return [];
}

export function isMatchLiveState(state: string | undefined): boolean {
  if (!state) return false;
  return ACTIVE_LIVE_STATES.has(state.trim().toLowerCase());
}

export function isLiveWindowOpen(fixtures: SyncUpcomingKickoff[], nowMs: number = Date.now()): boolean {
  for (const fx of fixtures) {
    if (isMatchLiveState(fx.state)) return true;
    const koMs = Date.parse(fx.dateUtc);
    if (!Number.isNaN(koMs)) {
      const elapsedMin = (nowMs - koMs) / 60000;
      if (elapsedMin >= -5 && elapsedMin <= 170) return true;
    }
  }
  return false;
}

export function getStaticFallbackSnapshot(): LiveSnapshot {
  return {
    updatedAtTsi: staticSyncStatus.lastSyncedAt,
    updatedAtIso: staticSyncStatus.lastSyncedIso,
    lastTickEpoch: 0,
    currentRound: staticSyncStatus.currentRound,
    standings: staticStandings.standings,
    liveAndUpcoming: staticSyncStatus.upcomingKickoffs ?? [],
  };
}

async function readTursoSnapshot(): Promise<LiveSnapshot | null> {
  const rows =
    (
      await tursoExecute([
        {
          sql: "SELECT payload_json FROM gold_datasets WHERE dataset_key = 'live-snapshot'",
        },
      ])
    )[0] || [];
  if (!rows.length || !rows[0].payload_json) return null;
  try {
    return JSON.parse(String(rows[0].payload_json)) as LiveSnapshot;
  } catch {
    return null;
  }
}

export async function runLiveTickIfDue(
  force: boolean = false
): Promise<{ snapshot: LiveSnapshot; refreshed: boolean; reason: string; apiCalls: number }> {
  const cfg = getTursoConfig();
  if (!cfg.enabled) {
    return {
      snapshot: getStaticFallbackSnapshot(),
      refreshed: false,
      reason: 'turso_not_configured',
      apiCalls: 0,
    };
  }

  const currentSnap = (await readTursoSnapshot()) || getStaticFallbackSnapshot();
  const nowEpoch = Math.floor(Date.now() / 1000);
  const elapsedSec = nowEpoch - (currentSnap.lastTickEpoch || 0);
  const fixtures = currentSnap.liveAndUpcoming?.length
    ? currentSnap.liveAndUpcoming
    : (staticSyncStatus.upcomingKickoffs ?? []);
  const windowOpen = isLiveWindowOpen(fixtures);

  if (!force && !windowOpen) {
    return { snapshot: currentSnap, refreshed: false, reason: 'no_active_match', apiCalls: 0 };
  }
  if (!force && elapsedSec < LIVE_COOLDOWN_SEC) {
    return {
      snapshot: currentSnap,
      refreshed: false,
      reason: `cooldown_${LIVE_COOLDOWN_SEC - elapsedSec}s`,
      apiCalls: 0,
    };
  }

  const keys = collectApiKeys();
  if (!keys.length) {
    return { snapshot: currentSnap, refreshed: false, reason: 'no_api_keys', apiCalls: 0 };
  }

  const { updatedAtTsi, updatedAtIso, quotaDate } = formatNowTsi();
  let apiCalls = 0;

  try {
    // 1) Fetch fresh Standings (1 API call)
    const stRaw = await fetchHighlightlyWithQuota(
      `/standings?leagueId=${LEAGUE_ID}&season=${SEASON}`,
      keys,
      quotaDate
    );
    if (!stRaw) {
      return { snapshot: currentSnap, refreshed: false, reason: 'quota_exhausted', apiCalls };
    }
    apiCalls += 1;

    const stItems = unwrapApiData(stRaw);
    const updatedStandings: StandingRow[] = stItems
      .map((item) => {
        const teamObj = (item.team || {}) as Record<string, unknown>;
        const tName = String(teamObj.name || item.teamName || '');
        const cid = resolveClubId(tName);
        const existing = staticStandingsByClub.get(cid);
        const club = clubsById.get(cid);
        const tot = (item.total || {}) as Record<string, unknown>;
        const hm = (item.home || {}) as Record<string, unknown>;
        const aw = (item.away || {}) as Record<string, unknown>;
        const gf = Number(tot.scoredGoals ?? 0);
        const ga = Number(tot.receivedGoals ?? 0);
        const hgf = Number(hm.scoredGoals ?? 0);
        const hga = Number(hm.receivedGoals ?? 0);
        const agf = Number(aw.scoredGoals ?? 0);
        const aga = Number(aw.receivedGoals ?? 0);

        return {
          rank: Number(item.position ?? existing?.rank ?? 0),
          clubId: cid,
          clubName: club?.name || tName,
          shortName: club?.shortName || cid.slice(0, 3).toUpperCase(),
          logo: existing?.logo || club?.logo || String(teamObj.logo || ''),
          overall: {
            played: Number(tot.games ?? 0),
            won: Number(tot.wins ?? 0),
            drawn: Number(tot.draws ?? 0),
            lost: Number(tot.loses ?? 0),
            goalsFor: gf,
            goalsAgainst: ga,
            goalDifference: gf - ga,
            points: Number(item.points ?? 0),
          },
          home: {
            played: Number(hm.games ?? 0),
            won: Number(hm.wins ?? 0),
            drawn: Number(hm.draws ?? 0),
            lost: Number(hm.loses ?? 0),
            goalsFor: hgf,
            goalsAgainst: hga,
            goalDifference: hgf - hga,
            points: Number(hm.wins ?? 0) * 3 + Number(hm.draws ?? 0),
          },
          away: {
            played: Number(aw.games ?? 0),
            won: Number(aw.wins ?? 0),
            drawn: Number(aw.draws ?? 0),
            lost: Number(aw.loses ?? 0),
            goalsFor: agf,
            goalsAgainst: aga,
            goalDifference: agf - aga,
            points: Number(aw.wins ?? 0) * 3 + Number(aw.draws ?? 0),
          },
          form: existing?.form || [],
          recentMatches: existing?.recentMatches || [],
          seasonTrends: existing?.seasonTrends || [],
        };
      })
      .sort((a, b) => a.rank - b.rank);

    // 2) Fetch /matches pages (2-3 API calls)
    const rawMatches: Array<Record<string, unknown>> = [];
    const p0 = await fetchHighlightlyWithQuota(
      `/matches?leagueId=${LEAGUE_ID}&season=${SEASON}`,
      keys,
      quotaDate
    );
    if (p0) {
      apiCalls += 1;
      rawMatches.push(...unwrapApiData(p0));
      const totalCount = Number(
        ((p0 as { pagination?: { totalCount?: number } }).pagination || {}).totalCount || 0
      );
      for (const offset of [100, 200]) {
        if (totalCount > 0 && offset >= totalCount) break;
        const pOff = await fetchHighlightlyWithQuota(
          `/matches?leagueId=${LEAGUE_ID}&season=${SEASON}&offset=${offset}`,
          keys,
          quotaDate
        );
        if (!pOff) break;
        apiCalls += 1;
        rawMatches.push(...unwrapApiData(pOff));
      }
    }

    const nowMs = Date.now();
    const liveAndUpcoming: SyncUpcomingKickoff[] = [];
    const recentFinished: NonNullable<LiveSnapshot['recentFinished']> = [];
    let maxFinishedRound = currentSnap.currentRound || staticSyncStatus.currentRound;

    for (const m of rawMatches) {
      const mid = Number(m.id || 0);
      const rawDate = String(m.date || '');
      if (!mid || !rawDate) continue;
      const stObj = (m.state || {}) as Record<string, unknown>;
      const desc = String(stObj.description || '');
      const scStr = String(((stObj.score || {}) as { current?: string }).current || '');
      const scParts = scStr.split('-').map((s) => s.trim());
      const hs = scParts.length === 2 && /^\d+$/.test(scParts[0]) ? Number(scParts[0]) : 0;
      const as = scParts.length === 2 && /^\d+$/.test(scParts[1]) ? Number(scParts[1]) : 0;
      const rMatch = String(m.round || '').match(/(\d+)$/);
      const roundNum = rMatch ? Number(rMatch[1]) : maxFinishedRound;

      const hTeam = (m.homeTeam || {}) as Record<string, unknown>;
      const aTeam = (m.awayTeam || {}) as Record<string, unknown>;
      const hRaw = String(hTeam.name || '');
      const aRaw = String(aTeam.name || '');
      const hid = resolveClubId(hRaw);
      const aid = resolveClubId(aRaw);
      const { date, kickoffTime } = formatTsiDateParts(rawDate);
      const hName = clubsById.get(hid)?.name || hRaw;
      const aName = clubsById.get(aid)?.name || aRaw;

      if (desc === 'Finished') {
        if (roundNum > maxFinishedRound) maxFinishedRound = roundNum;
        const ageHours = (nowMs - Date.parse(rawDate)) / 3600000;
        if (ageHours >= 0 && ageHours <= 24 * 8) {
          recentFinished.push({
            id: `hl-${hid}-${aid}-r${roundNum}`,
            round: roundNum,
            date,
            kickoffTime,
            homeClubId: hid,
            homeClubName: hName,
            awayClubId: aid,
            awayClubName: aName,
            homeScore: hs,
            awayScore: as,
            state: desc,
          });
        }
        continue;
      }

      liveAndUpcoming.push({
        id: mid,
        round: roundNum,
        dateUtc: rawDate,
        date,
        kickoffTime,
        homeClubId: hid,
        homeClubName: hName,
        home: hRaw,
        awayClubId: aid,
        awayClubName: aName,
        away: aRaw,
        homeScore: hs,
        awayScore: as,
        state: desc,
        clock: (stObj.clock as number | string | null | undefined) ?? null,
      });
    }

    liveAndUpcoming.sort((a, b) => a.dateUtc.localeCompare(b.dateUtc));
    recentFinished.sort((a, b) => b.round - a.round || b.date.localeCompare(a.date));

    const nextSnapshot: LiveSnapshot = {
      updatedAtTsi,
      updatedAtIso,
      lastTickEpoch: nowEpoch,
      currentRound: maxFinishedRound,
      standings: updatedStandings.length >= 18 ? updatedStandings : currentSnap.standings,
      liveAndUpcoming: liveAndUpcoming.slice(0, 25),
      recentFinished: recentFinished.slice(0, 18),
    };

    await tursoExecute([
      {
        sql: `INSERT INTO gold_datasets (dataset_key, payload_json, updated_at)
              VALUES ('live-snapshot', ?, ?)
              ON CONFLICT(dataset_key) DO UPDATE SET
                payload_json = excluded.payload_json,
                updated_at = excluded.updated_at`,
        args: [JSON.stringify(nextSnapshot), updatedAtIso],
      },
    ]);

    return { snapshot: nextSnapshot, refreshed: true, reason: 'live_updated', apiCalls };
  } catch (err) {
    return {
      snapshot: currentSnap,
      refreshed: false,
      reason: err instanceof Error ? err.message : 'live_error',
      apiCalls,
    };
  }
}

export async function getOrRefreshLiveSnapshot(): Promise<{
  snapshot: LiveSnapshot;
  refreshed: boolean;
  reason: string;
}> {
  const { snapshot, refreshed, reason } = await runLiveTickIfDue(false);
  return { snapshot, refreshed, reason };
}
