"""Çoklu lig veri toplayıcı: İkincil ligleri kota korumalı indirip Turso gold_datasets tablosuna yazar."""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from highlightly_client import BRONZE_DIR, HighlightlyClient
from leagues_config import get_enabled_leagues, get_league_by_slug
from sync_highlightly import unwrap_data
from turso_client import TursoClient

TSI_TZ = timezone(timedelta(hours=3))


def _format_tsi_parts(raw_utc: str) -> tuple[str, str]:
    s = str(raw_utc or "").strip()
    if not s:
        return "—", "19:00"
    try:
        dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        tsi = dt.astimezone(TSI_TZ)
        return tsi.strftime("%Y-%m-%d"), tsi.strftime("%H:%M")
    except ValueError:
        return s[:10], (s[11:16] if len(s) >= 16 else "19:00")


def _parse_round_num(round_raw: Any) -> int:
    m = re.search(r"(\d+)$", str(round_raw or "").strip())
    return int(m.group(1)) if m else 0


def _extract_standings_rows(raw_st: Any, form_by_team: dict[str, list[str]]) -> list[dict[str, Any]]:
    groups = raw_st.get("groups") if isinstance(raw_st, dict) else None
    rows_raw: list[dict[str, Any]] = []
    if isinstance(groups, list) and groups:
        for grp in groups:
            if isinstance(grp, dict) and isinstance(grp.get("standings"), list):
                rows_raw.extend(grp["standings"])
    if not rows_raw:
        rows_raw = [r for r in unwrap_data(raw_st) if isinstance(r, dict)]

    out: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    for idx, item in enumerate(rows_raw, start=1):
        team = item.get("team") if isinstance(item.get("team"), dict) else {}
        tid = str(team.get("id") or "")
        tname = str(team.get("name") or "").strip()
        if not tname or (tid and tid in seen_ids):
            continue
        if tid:
            seen_ids.add(tid)
        tot = item.get("total") if isinstance(item.get("total"), dict) else {}
        gf = int(tot.get("scoredGoals") or 0)
        ga = int(tot.get("receivedGoals") or 0)
        out.append(
            {
                "rank": int(item.get("position") or idx),
                "teamId": tid,
                "teamName": tname,
                "teamLogo": str(team.get("logo") or ""),
                "played": int(tot.get("games") or 0),
                "won": int(tot.get("wins") or 0),
                "drawn": int(tot.get("draws") or 0),
                "lost": int(tot.get("loses") or 0),
                "goalsFor": gf,
                "goalsAgainst": ga,
                "goalDifference": gf - ga,
                "points": int(item.get("points") or 0),
                "form": form_by_team.get(tid, []),
            }
        )
    out.sort(key=lambda r: (r["rank"], -r["points"], -r["goalDifference"]))
    return out


def _read_cached_match_detail(mid: int) -> dict[str, Any] | None:
    dpath = BRONZE_DIR / "match_details" / f"match_{mid}.json"
    if not dpath.exists():
        return None
    try:
        raw = json.loads(dpath.read_text(encoding="utf-8"))
        items = unwrap_data(raw)
        if items and isinstance(items[0], dict):
            return items[0]
        return raw if isinstance(raw, dict) else None
    except (OSError, json.JSONDecodeError):
        return None


def _read_cached_only(
    client: HighlightlyClient,
    cache_group: str,
    cache_name: str,
    params: dict[str, Any] | None = None,
) -> Any:
    path = client._cache_path(cache_group, cache_name, params)
    if path.exists():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None
    return None


def harvest_single_league(
    league: dict[str, Any],
    client: HighlightlyClient,
    reserve_quota: int = 20,
    *,
    refresh_feeds: bool = True,
    harvest_details: bool = True,
    upsert_only_if_updated: bool = False,
) -> dict[str, Any]:
    """Belirtilen ligin puan durumu, fikstür, özetler ve kalan maç detaylarını çekip Turso Gold üretir."""
    lid = str(league["id"])
    slug = str(league["slug"])
    season = str(league.get("season") or "2026")

    # 1) Metadata (/leagues/{id}) - kalıcı önbellek
    meta_raw = _read_cached_only(client, "leagues", f"league_{lid}")
    if meta_raw is None and refresh_feeds and not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
        meta_raw = client.get(
            f"/leagues/{lid}",
            cache_group="leagues",
            cache_name=f"league_{lid}",
        )
    meta_items = unwrap_data(meta_raw)
    if meta_items and isinstance(meta_items[0], dict):
        m0 = meta_items[0]
        if m0.get("logo"):
            league = {**league, "logo": m0["logo"]}
        cty = m0.get("country") if isinstance(m0.get("country"), dict) else {}
        if cty.get("logo"):
            league = {**league, "flag": cty["logo"]}

    # 2) Standings + Matches (paginated) + Highlights (refresh_feeds=False reads Bronze with 0 API calls)
    standings_raw: Any = None
    if refresh_feeds:
        if not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
            standings_raw = client.get(
                "/standings",
                params={"leagueId": lid, "season": season},
                cache_group="standings",
                cache_name=f"standings_{lid}_{season}",
                force_refresh=True,
            )
    else:
        standings_raw = _read_cached_only(
            client,
            "standings",
            f"standings_{lid}_{season}",
            {"leagueId": lid, "season": season},
        )

    matches_list: list[dict[str, Any]] = []
    if refresh_feeds:
        if not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
            p0 = client.get(
                "/matches",
                params={"leagueId": lid, "season": season},
                cache_group="matches",
                cache_name=f"matches_{lid}_{season}",
                force_refresh=True,
            )
            matches_list.extend(m for m in unwrap_data(p0) if isinstance(m, dict))
            total_count = 0
            if isinstance(p0, dict) and isinstance(p0.get("pagination"), dict):
                total_count = int(p0["pagination"].get("totalCount") or 0)
            for offset in (100, 200, 300, 400):
                if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
                    break
                if total_count > 0 and offset >= total_count:
                    break
                if total_count == 0 and len(matches_list) < offset:
                    break
                p_off = client.get(
                    "/matches",
                    params={"leagueId": lid, "season": season, "offset": offset},
                    cache_group="matches",
                    cache_name=f"matches_{lid}_{season}_offset{offset}",
                    force_refresh=True,
                )
                chunk = [m for m in unwrap_data(p_off) if isinstance(m, dict)]
                if not chunk:
                    break
                matches_list.extend(chunk)
    else:
        p0 = _read_cached_only(
            client,
            "matches",
            f"matches_{lid}_{season}",
            {"leagueId": lid, "season": season},
        )
        matches_list.extend(m for m in unwrap_data(p0) if isinstance(m, dict))
        for offset in (100, 200, 300, 400):
            p_off = _read_cached_only(
                client,
                "matches",
                f"matches_{lid}_{season}_offset{offset}",
                {"leagueId": lid, "season": season, "offset": offset},
            )
            chunk = [m for m in unwrap_data(p_off) if isinstance(m, dict)]
            if not chunk:
                break
            matches_list.extend(chunk)

    highlights_raw: Any = None
    if refresh_feeds:
        if not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
            highlights_raw = client.get(
                "/highlights",
                params={"leagueId": lid, "season": season},
                cache_group="highlights",
                cache_name=f"highlights_{lid}_{season}",
                force_refresh=True,
            )
    else:
        highlights_raw = _read_cached_only(
            client,
            "highlights",
            f"highlights_{lid}_{season}",
            {"leagueId": lid, "season": season},
        )

    # Deduplicate matches by ID
    matches_by_id: dict[int, dict[str, Any]] = {}
    for m in matches_list:
        if m.get("id") is not None:
            matches_by_id[int(m["id"])] = m

    # Identify finished & pending match details (newest first)
    finished_matches = sorted(
        (m for m in matches_by_id.values() if (m.get("state") or {}).get("description") == "Finished"),
        key=lambda m: str(m.get("date") or ""),
        reverse=True,
    )
    details_dir = BRONZE_DIR / "match_details"
    lineups_dir = BRONZE_DIR / "lineups"

    harvested_details = 0
    if harvest_details:
        for m in finished_matches:
            if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
                break
            mid = int(m["id"])
            has_d = (details_dir / f"match_{mid}.json").exists()
            has_l = (lineups_dir / f"lineup_{mid}.json").exists()
            if not has_d:
                client.get(f"/matches/{mid}", cache_group="match_details", cache_name=f"match_{mid}")
                harvested_details += 1
            if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
                break
            if not has_l:
                client.get(f"/lineups/{mid}", cache_group="lineups", cache_name=f"lineup_{mid}")
                if has_d:
                    harvested_details += 1

    # Build highlights index
    hl_by_match_id: dict[int, dict[str, str]] = {}
    featured_highlights: list[dict[str, str]] = []
    for item in unwrap_data(highlights_raw):
        if not isinstance(item, dict):
            continue
        embed = str(item.get("embedUrl") or item.get("url") or "").strip()
        url = str(item.get("url") or embed).strip()
        if not embed and not url:
            continue
        m_obj = item.get("match") if isinstance(item.get("match"), dict) else {}
        mid = int(m_obj["id"]) if m_obj.get("id") else 0
        title = str(item.get("title") or "").strip()
        img = str(item.get("imgUrl") or "").strip()
        if mid and mid not in hl_by_match_id:
            hl_by_match_id[mid] = {"url": url, "embedUrl": embed, "title": title, "imgUrl": img}
        if len(featured_highlights) < 12:
            featured_highlights.append(
                {
                    "matchId": str(mid) if mid else "",
                    "title": title,
                    "url": url,
                    "embedUrl": embed,
                    "imgUrl": img,
                }
            )

    # Compute form badges & aggregate top scorers/assists from harvested match_details
    form_by_team: dict[str, list[str]] = {}
    scorer_agg: dict[str, dict[str, Any]] = {}
    recent_finished: list[dict[str, Any]] = []
    upcoming_matches: list[dict[str, Any]] = []
    detailed_count = 0
    max_finished_round = 0

    # Chronological scan for form (oldest -> newest)
    for m in reversed(finished_matches):
        st = m.get("state") or {}
        sc = str(((st.get("score") or {}).get("current")) or "")
        parts = [s.strip() for s in sc.split("-")]
        if len(parts) != 2 or not parts[0].isdigit() or not parts[1].isdigit():
            continue
        hs, as_ = int(parts[0]), int(parts[1])
        ht = m.get("homeTeam") or {}
        at = m.get("awayTeam") or {}
        hid, aid = str(ht.get("id") or ""), str(at.get("id") or "")
        if hid:
            form_by_team.setdefault(hid, []).append("W" if hs > as_ else "L" if hs < as_ else "D")
        if aid:
            form_by_team.setdefault(aid, []).append("W" if as_ > hs else "L" if as_ < hs else "D")
    for tid in list(form_by_team.keys()):
        form_by_team[tid] = form_by_team[tid][-5:]

    for m in finished_matches:
        mid = int(m["id"])
        rnd = _parse_round_num(m.get("round"))
        if rnd > max_finished_round:
            max_finished_round = rnd
        st = m.get("state") or {}
        sc = str(((st.get("score") or {}).get("current")) or "")
        parts = [s.strip() for s in sc.split("-")]
        hs = int(parts[0]) if len(parts) == 2 and parts[0].isdigit() else 0
        as_ = int(parts[1]) if len(parts) == 2 and parts[1].isdigit() else 0
        ht = m.get("homeTeam") or {}
        at = m.get("awayTeam") or {}
        date_str, ko_str = _format_tsi_parts(str(m.get("date") or ""))

        detail = _read_cached_match_detail(mid)
        goal_notes: list[dict[str, Any]] = []
        has_details = detail is not None
        if detail:
            detailed_count += 1
            for ev in detail.get("events") or []:
                if not isinstance(ev, dict):
                    continue
                etype = str(ev.get("type") or "").strip().lower()
                if etype in ("goal", "penalty") or ("goal" in etype and "own" not in etype):
                    p_name = str(ev.get("player") or "").strip()
                    p_id = str(ev.get("playerId") or p_name)
                    t_obj = ev.get("team") if isinstance(ev.get("team"), dict) else {}
                    t_name = str(t_obj.get("name") or "").strip()
                    t_logo = str(t_obj.get("logo") or "").strip()
                    if p_name:
                        rec = scorer_agg.setdefault(
                            p_id,
                            {
                                "playerName": p_name,
                                "teamName": t_name,
                                "teamLogo": t_logo,
                                "goals": 0,
                                "assists": 0,
                            },
                        )
                        rec["goals"] += 1
                        goal_notes.append(
                            {
                                "playerName": p_name,
                                "minute": str(ev.get("time") or ""),
                                "teamName": t_name,
                            }
                        )
                    a_name = str(ev.get("assist") or "").strip()
                    a_id = str(ev.get("assistingPlayerId") or a_name)
                    if a_name:
                        arec = scorer_agg.setdefault(
                            a_id,
                            {
                                "playerName": a_name,
                                "teamName": t_name,
                                "teamLogo": t_logo,
                                "goals": 0,
                                "assists": 0,
                            },
                        )
                        arec["assists"] += 1

        if len(recent_finished) < 36:
            hl = hl_by_match_id.get(mid)
            recent_finished.append(
                {
                    "id": mid,
                    "round": rnd,
                    "date": date_str,
                    "kickoffTime": ko_str,
                    "homeName": str(ht.get("name") or ""),
                    "homeLogo": str(ht.get("logo") or ""),
                    "awayName": str(at.get("name") or ""),
                    "awayLogo": str(at.get("logo") or ""),
                    "homeScore": hs,
                    "awayScore": as_,
                    "hasDetails": has_details,
                    "highlightUrl": hl["url"] if hl else None,
                    "goalScorers": goal_notes[:6],
                }
            )

    for m in sorted(
        (m for m in matches_by_id.values() if (m.get("state") or {}).get("description") != "Finished"),
        key=lambda m: str(m.get("date") or ""),
    ):
        mid = int(m["id"])
        rnd = _parse_round_num(m.get("round"))
        st = m.get("state") or {}
        desc = str(st.get("description") or "Not started")
        sc = str(((st.get("score") or {}).get("current")) or "")
        parts = [s.strip() for s in sc.split("-")]
        hs = int(parts[0]) if len(parts) == 2 and parts[0].isdigit() else None
        as_ = int(parts[1]) if len(parts) == 2 and parts[1].isdigit() else None
        ht = m.get("homeTeam") or {}
        at = m.get("awayTeam") or {}
        date_str, ko_str = _format_tsi_parts(str(m.get("date") or ""))
        if len(upcoming_matches) < 25:
            upcoming_matches.append(
                {
                    "id": mid,
                    "round": rnd,
                    "date": date_str,
                    "kickoffTime": ko_str,
                    "homeName": str(ht.get("name") or ""),
                    "homeLogo": str(ht.get("logo") or ""),
                    "awayName": str(at.get("name") or ""),
                    "awayLogo": str(at.get("logo") or ""),
                    "state": desc,
                    "homeScore": hs,
                    "awayScore": as_,
                }
            )

    standings_rows = _extract_standings_rows(standings_raw, form_by_team)
    top_scorers = sorted(
        scorer_agg.values(),
        key=lambda x: (-x["goals"], -x["assists"], x["playerName"]),
    )[:15]

    now_tsi = datetime.now(TSI_TZ)
    finished_total = len(finished_matches)
    sync_pct = round((detailed_count / finished_total) * 100.0, 1) if finished_total else 100.0

    summary_payload = {
        "league": league,
        "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M TSİ"),
        "updatedAtIso": now_tsi.isoformat(),
        "currentRound": max_finished_round,
        "totalMatches": len(matches_by_id),
        "finishedMatches": finished_total,
        "detailedMatches": detailed_count,
        "syncPercent": sync_pct,
        "standings": standings_rows,
        "recentMatches": recent_finished,
        "upcomingMatches": upcoming_matches,
        "topScorers": top_scorers,
        "highlights": featured_highlights,
    }

    if not upsert_only_if_updated or harvested_details > 0:
        turso = TursoClient()
        if turso.enabled:
            turso.init_schema()
            turso.upsert_gold(f"league:{slug}:summary", json.dumps(summary_payload, ensure_ascii=False))

    return {
        "slug": slug,
        "standings": len(standings_rows),
        "matches": len(matches_by_id),
        "finished": finished_total,
        "detailed": detailed_count,
        "harvested_now": harvested_details,
        "api_requests": client.requests_made_this_run,
        "remaining_quota": client.total_remaining_safe_quota(),
    }


def harvest_enabled_secondary_leagues(
    client: HighlightlyClient,
    reserve_quota: int = 35,
) -> list[dict[str, Any]]:
    """2 aşamalı kuyruk: Önce tüm aktif liglerin puan/fikstür/özetlerini yeniler, sonra artan kotayla maç detaylarını doldurur."""
    leagues = get_enabled_leagues(include_primary=False)
    by_slug: dict[str, dict[str, Any]] = {}

    # Pass 1: Puan durumu, fikstür ve video özetleri (tüm ligler anında güncel kalsın)
    for lg in leagues:
        if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
            break
        res1 = harvest_single_league(
            lg,
            client,
            reserve_quota=reserve_quota,
            refresh_feeds=True,
            harvest_details=False,
        )
        by_slug[lg["slug"]] = res1

    # Pass 2: Öncelik sırasına göre eksik maç detaylarını (/matches/{id} + /lineups/{id}) doldur
    for lg in leagues:
        if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
            break
        res2 = harvest_single_league(
            lg,
            client,
            reserve_quota=reserve_quota,
            refresh_feeds=False,
            harvest_details=True,
            upsert_only_if_updated=True,
        )
        by_slug[lg["slug"]] = res2

    return [by_slug[lg["slug"]] for lg in leagues if lg["slug"] in by_slug]


def main() -> None:
    parser = argparse.ArgumentParser(description="LigaMetric Çoklu Lig Veri Toplayıcı")
    parser.add_argument("--slug", type=str, default="premier-league", help="İndirilecek ikincil lig slug'ı")
    parser.add_argument("--all-enabled", action="store_true", help="Tüm etkin ikincil ligleri indir")
    parser.add_argument("--rebuild-only", action="store_true", help="0 API isteği ile yerel Bronze'dan Turso Gold özetlerini yeniden üret")
    parser.add_argument("--budget", type=int, default=45, help="Bu çalıştırmadaki azami API isteği")
    parser.add_argument("--reserve", type=int, default=20, help="Günlük güvenli kotadan saklanacak rezerv")
    args = parser.parse_args()

    if args.rebuild_only:
        client = HighlightlyClient(max_requests_per_run=0)
        targets = (
            get_enabled_leagues(include_primary=False)
            if args.all_enabled
            else [lg for lg in [get_league_by_slug(args.slug)] if lg and not lg.get("primary")]
        )
        res = [
            harvest_single_league(
                lg,
                client,
                reserve_quota=args.reserve,
                refresh_feeds=False,
                harvest_details=False,
            )
            for lg in targets
        ]
        print("[MultiLeague] Rebuild Özet (0 API):", json.dumps(res, ensure_ascii=False))
        return

    client = HighlightlyClient(max_requests_per_run=args.budget)
    if args.all_enabled:
        res = harvest_enabled_secondary_leagues(client, reserve_quota=args.reserve)
        print("[MultiLeague] Özet:", json.dumps(res, ensure_ascii=False))
    else:
        lg = get_league_by_slug(args.slug)
        if not lg or lg.get("primary"):
            raise SystemExit(f"Geçerli bir ikincil lig bulunamadı: {args.slug}")
        res = harvest_single_league(lg, client, reserve_quota=args.reserve)
        print("[MultiLeague] Özet:", json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
