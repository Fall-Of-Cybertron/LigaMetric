export interface LeagueConfig {
  slug: string;
  id: number;
  name: string;
  shortName: string;
  country: string;
  countryTr: string;
  countryCode: string;
  logo: string;
  flag: string;
  season: string;
  priority: number;
  enabled: boolean;
  primary: boolean;
}

export const TRACKED_LEAGUES: LeagueConfig[] = [
  {
    slug: 'super-lig',
    id: 173537,
    name: 'Süper Lig',
    shortName: 'Süper Lig',
    country: 'Turkey',
    countryTr: 'Türkiye',
    countryCode: 'TR',
    logo: 'https://highlightly.net/soccer/images/leagues/173537.png',
    flag: 'https://highlightly.net/soccer/images/countries/TR.svg',
    season: '2026',
    priority: 1,
    enabled: true,
    primary: true,
  },
  {
    slug: 'premier-league',
    id: 33973,
    name: 'Premier League',
    shortName: 'Premier League',
    country: 'England',
    countryTr: 'İngiltere',
    countryCode: 'GB-ENG',
    logo: 'https://highlightly.net/soccer/images/leagues/33973.png',
    flag: 'https://highlightly.net/soccer/images/countries/GB-ENG.svg',
    season: '2026',
    priority: 2,
    enabled: true,
    primary: false,
  },
  {
    slug: 'champions-league',
    id: 2486,
    name: 'UEFA Champions League',
    shortName: 'Champions League',
    country: 'World',
    countryTr: 'Avrupa',
    countryCode: 'World',
    logo: 'https://highlightly.net/soccer/images/leagues/2486.png',
    flag: 'https://highlightly.net/soccer/images/countries/World.png',
    season: '2026',
    priority: 3,
    enabled: false,
    primary: false,
  },
  {
    slug: 'europa-league',
    id: 3337,
    name: 'UEFA Europa League',
    shortName: 'Europa League',
    country: 'World',
    countryTr: 'Avrupa',
    countryCode: 'World',
    logo: 'https://highlightly.net/soccer/images/leagues/3337.png',
    flag: 'https://highlightly.net/soccer/images/countries/World.png',
    season: '2026',
    priority: 4,
    enabled: false,
    primary: false,
  },
  {
    slug: 'ligue-1',
    id: 52695,
    name: 'Ligue 1',
    shortName: 'Ligue 1',
    country: 'France',
    countryTr: 'Fransa',
    countryCode: 'FR',
    logo: 'https://highlightly.net/soccer/images/leagues/52695.png',
    flag: 'https://highlightly.net/soccer/images/countries/FR.svg',
    season: '2026',
    priority: 5,
    enabled: false,
    primary: false,
  },
];

export const ENABLED_LEAGUES: LeagueConfig[] = TRACKED_LEAGUES.filter((l) => l.enabled).sort(
  (a, b) => a.priority - b.priority
);

export function getLeagueBySlug(slug: string): LeagueConfig | undefined {
  return ENABLED_LEAGUES.find((l) => l.slug === slug);
}
