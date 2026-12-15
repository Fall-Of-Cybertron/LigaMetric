"""Merkezi çoklu lig kataloğu (Highlightly API resmi ID, logo, bayrak ve öncelik sırası)."""

from __future__ import annotations

from typing import Any

TRACKED_LEAGUES: list[dict[str, Any]] = [
    {
        "slug": "super-lig",
        "id": 173537,
        "name": "Süper Lig",
        "shortName": "Süper Lig",
        "country": "Turkey",
        "countryTr": "Türkiye",
        "countryCode": "TR",
        "logo": "https://highlightly.net/soccer/images/leagues/173537.png",
        "flag": "https://highlightly.net/soccer/images/countries/TR.svg",
        "season": "2026",
        "priority": 1,
        "enabled": True,
        "primary": True,
    },
    {
        "slug": "premier-league",
        "id": 33973,
        "name": "Premier League",
        "shortName": "Premier League",
        "country": "England",
        "countryTr": "İngiltere",
        "countryCode": "GB-ENG",
        "logo": "https://highlightly.net/soccer/images/leagues/33973.png",
        "flag": "https://highlightly.net/soccer/images/countries/GB-ENG.svg",
        "season": "2026",
        "priority": 2,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "champions-league",
        "id": 2486,
        "name": "UEFA Champions League",
        "shortName": "UCL",
        "country": "World",
        "countryTr": "Avrupa",
        "countryCode": "World",
        "logo": "https://highlightly.net/soccer/images/leagues/2486.png",
        "flag": "https://highlightly.net/soccer/images/countries/World.png",
        "season": "2026",
        "priority": 3,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "europa-league",
        "id": 3337,
        "name": "UEFA Europa League",
        "shortName": "UEL",
        "country": "World",
        "countryTr": "Avrupa",
        "countryCode": "World",
        "logo": "https://highlightly.net/soccer/images/leagues/3337.png",
        "flag": "https://highlightly.net/soccer/images/countries/World.png",
        "season": "2026",
        "priority": 4,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "conference-league",
        "id": 722432,
        "name": "UEFA Conference League",
        "shortName": "UECL",
        "country": "World",
        "countryTr": "Avrupa",
        "countryCode": "World",
        "logo": "https://highlightly.net/soccer/images/leagues/722432.png",
        "flag": "https://highlightly.net/soccer/images/countries/World.png",
        "season": "2026",
        "priority": 5,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "la-liga",
        "id": 119924,
        "name": "La Liga",
        "shortName": "LaLiga",
        "country": "Spain",
        "countryTr": "İspanya",
        "countryCode": "ES",
        "logo": "https://highlightly.net/soccer/images/leagues/119924.png",
        "flag": "https://highlightly.net/soccer/images/countries/ES.svg",
        "season": "2026",
        "priority": 6,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "bundesliga",
        "id": 67162,
        "name": "Bundesliga",
        "shortName": "Bundesliga",
        "country": "Germany",
        "countryTr": "Almanya",
        "countryCode": "DE",
        "logo": "https://highlightly.net/soccer/images/leagues/67162.png",
        "flag": "https://highlightly.net/soccer/images/countries/DE.svg",
        "season": "2026",
        "priority": 7,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "serie-a",
        "id": 115669,
        "name": "Serie A",
        "shortName": "Serie A",
        "country": "Italy",
        "countryTr": "İtalya",
        "countryCode": "IT",
        "logo": "https://highlightly.net/soccer/images/leagues/115669.png",
        "flag": "https://highlightly.net/soccer/images/countries/IT.svg",
        "season": "2026",
        "priority": 8,
        "enabled": True,
        "primary": False,
    },
    {
        "slug": "ligue-1",
        "id": 52695,
        "name": "Ligue 1",
        "shortName": "Ligue 1",
        "country": "France",
        "countryTr": "Fransa",
        "countryCode": "FR",
        "logo": "https://highlightly.net/soccer/images/leagues/52695.png",
        "flag": "https://highlightly.net/soccer/images/countries/FR.svg",
        "season": "2026",
        "priority": 9,
        "enabled": True,
        "primary": False,
    },
]


def get_enabled_leagues(include_primary: bool = True) -> list[dict[str, Any]]:
    items = [
        lg
        for lg in TRACKED_LEAGUES
        if lg.get("enabled") and (include_primary or not lg.get("primary"))
    ]
    return sorted(items, key=lambda x: int(x.get("priority") or 99))


def get_league_by_slug(slug: str) -> dict[str, Any] | None:
    for lg in TRACKED_LEAGUES:
        if lg.get("slug") == slug:
            return lg
    return None
