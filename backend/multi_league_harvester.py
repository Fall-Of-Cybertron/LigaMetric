"""Çoklu lig Phase-2 veri toplayıcı: 2D kadro, 40 istatistik, şut, SofaScore reyting, kulüp/oyuncu profilleri ve haftalık Altın 11 üretip Turso gold_datasets tablosuna yazar."""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timedelta, timezone
from typing import Any

from highlightly_client import BRONZE_DIR, HighlightlyClient
from leagues_config import get_enabled_leagues, get_league_by_slug
from media_enrichment import load_media_cache
from sync_highlightly import (
    STAT_META_BY_NAME,
    _apply_real_player_profile,
    _compute_sofascore_match_rating,
    _fix_mojibake,
    _format_forecast_tr,
    _format_referee_name,
    _normalize_goal_target,
    _shorten_name,
    _translate_position,
    unwrap_data,
)
from turso_client import TursoClient

TSI_TZ = timezone(timedelta(hours=3))

# Phase-2 dinamik Altın 11 dizilişleri (GK=1 sabit)
_TOTW_FORMATIONS: tuple[tuple[str, int, int, int], ...] = (
    ("4-3-3", 4, 3, 3),
    ("4-4-2", 4, 4, 2),
    ("3-4-3", 3, 4, 3),
    ("3-5-2", 3, 5, 2),
    ("4-5-1", 4, 5, 1),
)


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


def _parse_minute_pair(raw_time: Any) -> tuple[int, int | None]:
    s = str(raw_time or "45").strip().replace("'", "")
    if "+" in s:
        left, right = s.split("+", 1)
        m = int(re.sub(r"[^0-9]", "", left) or 45)
        a = int(re.sub(r"[^0-9]", "", right) or 0)
        return m, (a if a > 0 else None)
    return int(re.sub(r"[^0-9]", "", s) or 45), None


def _player_slug(name: str, team_id: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", _fix_mojibake(name).lower()).strip("-") or "player"
    return f"t{team_id}-{base[:32]}"


def _stat_num(val: Any) -> float:
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val or "0").replace("%", "").replace(",", ".").strip()
    try:
        return float(s)
    except ValueError:
        return 0.0


def _extract_stats_maps(detail: dict[str, Any], home_id: str, away_id: str) -> tuple[dict[str, float], dict[str, float]]:
    raw_stats = detail.get("statistics")
    if not isinstance(raw_stats, list):
        return {}, {}
    h_map: dict[str, float] = {}
    a_map: dict[str, float] = {}
    for idx, block in enumerate(raw_stats):
        if not isinstance(block, dict):
            continue
        t_obj = block.get("team") if isinstance(block.get("team"), dict) else {}
        tid = str(t_obj.get("id") or "")
        if tid and tid == home_id:
            target = h_map
        elif tid and tid == away_id:
            target = a_map
        elif idx == 0:
            target = h_map
        else:
            target = a_map
        for entry in block.get("statistics") or []:
            if not isinstance(entry, dict):
                continue
            dname = str(entry.get("displayName") or "").strip()
            if dname:
                target[dname] = _stat_num(entry.get("value"))
    return h_map, a_map


def _build_gold_stats(h_map: dict[str, float], a_map: dict[str, float], hs: int, as_: int) -> list[dict[str, Any]]:
    if not h_map and not a_map:
        h_xg = round(hs * 0.78 + 0.3, 2)
        a_xg = round(as_ * 0.78 + 0.3, 2)
        return [
            {"key": "expected_goals", "label": "Gol Beklentisi (xG)", "category": "Hücum & xG", "homeValue": h_xg, "awayValue": a_xg, "homeNumeric": h_xg, "awayNumeric": a_xg},
            {"key": "possession", "label": "Topla Oynama (%)", "category": "Genel & Topla Oynama", "homeValue": "%50", "awayValue": "%50", "homeNumeric": 50, "awayNumeric": 50, "unit": "%"},
        ]

    gold_stats: list[dict[str, Any]] = []
    for api_disp, (s_key, tr_label, s_cat, unit) in STAT_META_BY_NAME.items():
        h_num = float(h_map.get(api_disp, 0))
        a_num = float(a_map.get(api_disp, 0))
        if unit == "%":
            if h_num <= 1 and a_num <= 1 and (h_num > 0 or a_num > 0):
                h_num = round(h_num * 100, 1)
                a_num = round(a_num * 100, 1)
            h_str: Any = f"%{int(round(h_num))}" if h_num == int(h_num) else f"%{h_num}"
            a_str: Any = f"%{int(round(a_num))}" if a_num == int(a_num) else f"%{a_num}"
        else:
            h_str = int(h_num) if h_num == int(h_num) else round(h_num, 2)
            a_str = int(a_num) if a_num == int(a_num) else round(a_num, 2)
        row: dict[str, Any] = {
            "key": s_key,
            "label": tr_label,
            "category": s_cat,
            "homeValue": h_str,
            "awayValue": a_str,
            "homeNumeric": h_num,
            "awayNumeric": a_num,
        }
        if unit:
            row["unit"] = unit
        gold_stats.append(row)
    return gold_stats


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


def _read_cached_json(path_str: Any) -> Any:
    if path_str.exists():
        try:
            return json.loads(path_str.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None
    return None


def _read_cached_only(
    client: HighlightlyClient,
    cache_group: str,
    cache_name: str,
    params: dict[str, Any] | None = None,
) -> Any:
    return _read_cached_json(client._cache_path(cache_group, cache_name, params))


def _read_cached_match_detail(mid: int) -> dict[str, Any] | None:
    raw = _read_cached_json(BRONZE_DIR / "match_details" / f"match_{mid}.json")
    if raw is None:
        return None
    items = unwrap_data(raw)
    if items and isinstance(items[0], dict):
        return items[0]
    return raw if isinstance(raw, dict) else None


def _read_cached_lineup(mid: int) -> dict[str, Any] | None:
    raw = _read_cached_json(BRONZE_DIR / "lineups" / f"lineup_{mid}.json")
    if isinstance(raw, dict):
        return raw
    items = unwrap_data(raw)
    return items[0] if items and isinstance(items[0], dict) else None


def _read_cached_player_profile(pid: str) -> dict[str, Any] | None:
    if not pid.startswith("hl-"):
        return None
    raw_id = pid[3:]
    if not raw_id.isdigit():
        return None
    raw = _read_cached_json(BRONZE_DIR / "players" / f"player_{raw_id}.json")
    if raw is None:
        return None
    items = unwrap_data(raw)
    if items and isinstance(items[0], dict):
        return items[0]
    return raw if isinstance(raw, dict) else None


def _pick_dynamic_totw(candidates: list[dict[str, Any]], max_per_club: int = 4) -> dict[str, Any] | None:
    best: dict[str, Any] | None = None
    best_score = -1.0

    for fname, n_df, n_mf, n_fw in _TOTW_FORMATIONS:
        quotas = {"GK": 1, "DF": n_df, "MF": n_mf, "FW": n_fw}
        picked: dict[str, list[dict[str, Any]]] = {"GK": [], "DF": [], "MF": [], "FW": []}
        used_ids: set[str] = set()
        club_counts: dict[str, int] = {}

        for club_limit in (max_per_club, None):
            for c in candidates:
                grp = c["positionGroup"]
                if grp not in quotas or len(picked[grp]) >= quotas[grp]:
                    continue
                pid = c["playerId"]
                if pid in used_ids:
                    continue
                tid = c["teamId"]
                if club_limit is not None and club_counts.get(tid, 0) >= club_limit:
                    continue
                used_ids.add(pid)
                club_counts[tid] = club_counts.get(tid, 0) + 1
                picked[grp].append(c)

        if any(len(picked[g]) < quotas[g] for g in quotas):
            continue
        score = sum(float(s["weekRating"]) for g in picked for s in picked[g])
        if score > best_score:
            best_score = score
            best = {
                "formation": fname,
                "gk": picked["GK"],
                "df": picked["DF"],
                "mf": picked["MF"],
                "fw": picked["FW"],
            }
    return best


def _upsert_gold_batch(turso: TursoClient, items: list[tuple[str, str]], batch_size: int = 15) -> None:
    if not turso.enabled or not items:
        return
    turso.init_schema()
    ts = datetime.now(TSI_TZ).isoformat()
    sql = """
        INSERT INTO gold_datasets (dataset_key, payload_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(dataset_key) DO UPDATE SET
            payload_json = excluded.payload_json,
            updated_at = excluded.updated_at
    """
    step = max(1, batch_size)
    for i in range(0, len(items), step):
        chunk = items[i : i + step]
        stmts = [(sql, [k, payload, ts]) for k, payload in chunk]
        try:
            turso.execute_batch(stmts)
        except Exception:
            for sub_i in range(0, len(chunk), 4):
                sub = chunk[sub_i : sub_i + 4]
                turso.execute_batch([(sql, [k, payload, ts]) for k, payload in sub])


def _process_match_detail_phase2(
    *,
    mid: int,
    rnd: int,
    date_str: str,
    ko_str: str,
    hs: int,
    as_: int,
    ht_obj: dict[str, Any],
    at_obj: dict[str, Any],
    detail: dict[str, Any],
    lineup: dict[str, Any] | None,
    hl_clips: list[dict[str, str]],
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Tek bir maç için 2D kadro, 40 istatistik, şutlar, olaylar ve SofaScore reytinglerini üretir."""
    hid = str(ht_obj.get("id") or "")
    hname = _fix_mojibake(str(ht_obj.get("name") or "")).strip()
    hlogo = str(ht_obj.get("logo") or "").strip()
    aid = str(at_obj.get("id") or "")
    aname = _fix_mojibake(str(at_obj.get("name") or "")).strip()
    alogo = str(at_obj.get("logo") or "").strip()

    venue_obj = detail.get("venue") if isinstance(detail.get("venue"), dict) else {}
    ref_obj = detail.get("referee") if isinstance(detail.get("referee"), dict) else {}
    fc_obj = detail.get("forecast") if isinstance(detail.get("forecast"), dict) else {}
    cap_int = int(re.sub(r"[^0-9]", "", str(venue_obj.get("capacity") or "0")) or 0)

    h_stats_map, a_stats_map = _extract_stats_maps(detail, hid, aid)
    gold_stats = _build_gold_stats(h_stats_map, a_stats_map, hs, as_)
    h_xg = float(h_stats_map.get("Expected Goals") or round(hs * 0.78 + 0.35, 2))
    a_xg = float(a_stats_map.get("Expected Goals") or round(as_ * 0.78 + 0.35, 2))

    # Build events + per-player stat accumulators
    p_info: dict[str, dict[str, Any]] = {}
    p_by_team_name: dict[tuple[str, str], str] = {}
    per_p_ev: dict[str, dict[str, Any]] = {}

    def _get_ev_acc(pid: str) -> dict[str, Any]:
        return per_p_ev.setdefault(
            pid,
            {
                "open_goals": 0,
                "pen_goals": 0,
                "own_goals": 0,
                "assists": 0,
                "yc": 0,
                "rc": 0,
                "yc_flag": False,
                "rc_flag": False,
                "sub_in_min": None,
                "sub_out_min": None,
                "sent_off_min": None,
            },
        )

    def _register(
        raw_pid: Any,
        raw_name: str,
        tid: str,
        tname: str,
        tlogo: str,
        pos_raw: str = "Midfielder",
        shirt_no: int = 0,
    ) -> str:
        clean_name = _fix_mojibake(raw_name.strip())
        if not clean_name:
            return ""
        key_name = clean_name.lower()
        pid = f"hl-{raw_pid}" if raw_pid else p_by_team_name.get((tid, key_name)) or _player_slug(clean_name, tid)
        tr_pos, pos_grp = _translate_position(pos_raw)
        if pid not in p_info:
            p_info[pid] = {
                "playerId": pid,
                "fullName": clean_name,
                "name": _shorten_name(clean_name) if " " in clean_name else clean_name,
                "shirtNumber": int(shirt_no or 0),
                "teamId": tid,
                "teamName": tname,
                "teamLogo": tlogo,
                "positionMain": tr_pos,
                "positionGroup": pos_grp,
            }
        else:
            existing = p_info[pid]
            if len(clean_name) > len(existing["fullName"]) and "." not in clean_name:
                existing["fullName"] = clean_name
                existing["name"] = _shorten_name(clean_name) if " " in clean_name else clean_name
            if shirt_no and not existing["shirtNumber"]:
                existing["shirtNumber"] = int(shirt_no)
            if pos_raw and pos_raw != "Midfielder":
                existing["positionMain"] = tr_pos
                existing["positionGroup"] = pos_grp
        p_by_team_name[(tid, key_name)] = pid
        return pid

    # Pre-register lineup players
    lineup_h_block = (lineup.get("homeTeam") if isinstance(lineup, dict) else {}) or {}
    lineup_a_block = (lineup.get("awayTeam") if isinstance(lineup, dict) else {}) or {}
    for side_block, tid, tname, tlogo in (
        (lineup_h_block, hid, hname, hlogo),
        (lineup_a_block, aid, aname, alogo),
    ):
        for row in side_block.get("initialLineup") or []:
            if isinstance(row, list):
                for node in row:
                    if isinstance(node, dict) and node.get("name"):
                        _register(node.get("id"), str(node["name"]), tid, tname, tlogo, str(node.get("position") or "Midfielder"), int(node.get("number") or 0))
        for node in side_block.get("substitutes") or []:
            if isinstance(node, dict) and node.get("name"):
                _register(node.get("id"), str(node["name"]), tid, tname, tlogo, str(node.get("position") or "Midfielder"), int(node.get("number") or 0))

    # Parse Events
    gold_events: list[dict[str, Any]] = []
    ht_home_goals = 0
    ht_away_goals = 0
    raw_events = detail.get("events") if isinstance(detail.get("events"), list) else []
    for ev_idx, ev in enumerate(raw_events):
        if not isinstance(ev, dict):
            continue
        t_obj = ev.get("team") if isinstance(ev.get("team"), dict) else {}
        tid = str(t_obj.get("id") or "")
        if tid == aid:
            tid, tname, tlogo = aid, aname, alogo
        else:
            tid, tname, tlogo = hid, hname, hlogo
        min_num, added_num = _parse_minute_pair(ev.get("time"))
        etype_raw = str(ev.get("type") or "").strip()
        el = etype_raw.lower()
        p_raw = str(ev.get("player") or "").strip()
        if not p_raw:
            continue
        pid = _register(ev.get("playerId"), p_raw, tid, tname, tlogo)
        acc = _get_ev_acc(pid)
        p_disp = p_info[pid]["name"]

        if "own" in el and "goal" in el:
            acc["own_goals"] += 1
            if min_num <= 45:
                if tid == hid:
                    ht_away_goals += 1
                else:
                    ht_home_goals += 1
            gold_events.append({
                "id": f"{mid}-ev-{ev_idx}",
                "minute": min_num,
                **({"addedTime": added_num} if added_num else {}),
                "type": "goal",
                "clubId": tid,
                "playerId": pid,
                "playerName": p_disp,
                "description": f"{p_disp} (Kendi Kalesine)",
            })
        elif el in ("goal", "penalty") or ("goal" in el and "missed" not in el):
            is_pen = "penalty" in el
            if is_pen:
                acc["pen_goals"] += 1
            else:
                acc["open_goals"] += 1
            if min_num <= 45:
                if tid == hid:
                    ht_home_goals += 1
                else:
                    ht_away_goals += 1
            a_raw = str(ev.get("assist") or "").strip()
            a_pid = ""
            a_disp = ""
            if a_raw:
                a_pid = _register(ev.get("assistingPlayerId"), a_raw, tid, tname, tlogo)
                if a_pid:
                    _get_ev_acc(a_pid)["assists"] += 1
                    a_disp = p_info[a_pid]["name"]
            desc = f"{p_disp} (Penaltı)" if is_pen else p_disp
            gold_events.append({
                "id": f"{mid}-ev-{ev_idx}",
                "minute": min_num,
                **({"addedTime": added_num} if added_num else {}),
                "type": "goal",
                "clubId": tid,
                "playerId": pid,
                "playerName": p_disp,
                **({"secondaryPlayerId": a_pid, "secondaryPlayerName": a_disp} if a_pid else {}),
                "description": desc,
            })
        elif "yellow" in el and "red" in el:
            acc["yc"] += 1
            acc["rc"] += 1
            acc["yc_flag"] = True
            acc["rc_flag"] = True
            acc["sent_off_min"] = min_num
            gold_events.append({
                "id": f"{mid}-ev-{ev_idx}",
                "minute": min_num,
                **({"addedTime": added_num} if added_num else {}),
                "type": "red_card",
                "clubId": tid,
                "playerId": pid,
                "playerName": p_disp,
                "description": "2. Sarıdan Kırmızı Kart",
            })
        elif "red" in el:
            acc["rc"] += 1
            acc["rc_flag"] = True
            acc["sent_off_min"] = min_num
            gold_events.append({
                "id": f"{mid}-ev-{ev_idx}",
                "minute": min_num,
                **({"addedTime": added_num} if added_num else {}),
                "type": "red_card",
                "clubId": tid,
                "playerId": pid,
                "playerName": p_disp,
                "description": "Kırmızı Kart",
            })
        elif "yellow" in el:
            acc["yc"] += 1
            acc["yc_flag"] = True
            if acc["yc"] >= 2 and not acc["rc_flag"]:
                acc["rc"] += 1
                acc["rc_flag"] = True
                acc["sent_off_min"] = min_num
            gold_events.append({
                "id": f"{mid}-ev-{ev_idx}",
                "minute": min_num,
                **({"addedTime": added_num} if added_num else {}),
                "type": "yellow_card",
                "clubId": tid,
                "playerId": pid,
                "playerName": p_disp,
                "description": "Sarı Kart",
            })
        elif "sub" in el:
            out_raw = str(ev.get("substituted") or "").strip()
            acc["sub_in_min"] = min_num
            out_pid = ""
            out_disp = ""
            if out_raw:
                out_pid = _register(ev.get("assistingPlayerId"), out_raw, tid, tname, tlogo)
                if out_pid:
                    _get_ev_acc(out_pid)["sub_out_min"] = min_num
                    out_disp = p_info[out_pid]["name"]
            gold_events.append({
                "id": f"{mid}-ev-{ev_idx}",
                "minute": min_num,
                **({"addedTime": added_num} if added_num else {}),
                "type": "substitution",
                "clubId": tid,
                "playerId": pid,
                "playerName": p_disp,
                **({"secondaryPlayerId": out_pid, "secondaryPlayerName": out_disp} if out_pid else {}),
                "description": f"{p_disp} ↔ {out_disp}" if out_disp else p_disp,
            })

    # Parse Shots
    gold_shots: list[dict[str, Any]] = []
    player_shots: dict[str, dict[str, Any]] = {}
    for side_key, tid, tname, tlogo in (("homeTeam", hid, hname, hlogo), ("awayTeam", aid, aname, alogo)):
        for sh_idx, sh in enumerate(((detail.get(side_key) or {}).get("shots") or [])):
            if not isinstance(sh, dict):
                continue
            sh_name = _fix_mojibake(str(sh.get("playerName") or "").strip())
            if not sh_name or sh_name.lower() == "oyuncu":
                continue
            pid = _register(None, sh_name, tid, tname, tlogo, "Forward", 9)
            outcome_raw = str(sh.get("outcome") or "Missed")
            outcome = outcome_raw if outcome_raw in ("Goal", "Saved", "Blocked", "Missed") else "Missed"
            min_clean, _ = _parse_minute_pair(sh.get("time"))
            sh_xg = 0.34 if outcome == "Goal" else (0.14 if outcome == "Saved" else 0.08)
            pst = player_shots.setdefault(pid, {"total": 0, "on_target": 0, "blocked": 0, "missed": 0, "xg": 0.0})
            pst["total"] += 1
            pst["xg"] += sh_xg
            if outcome in ("Goal", "Saved"):
                pst["on_target"] += 1
            elif outcome == "Blocked":
                pst["blocked"] += 1
            else:
                pst["missed"] += 1
            gold_shots.append({
                "id": f"{mid}-sh-{tid}-{sh_idx}",
                "minute": min_clean,
                "clubId": tid,
                "playerId": pid,
                "playerName": p_info[pid]["name"],
                "xG": sh_xg,
                "psxG": 0.68 if outcome == "Goal" else (0.24 if outcome == "Saved" else 0),
                "goalTarget": _normalize_goal_target(sh.get("goalTarget"), outcome),
                "outcome": outcome,
                "bodyPart": "Sağ Ayak",
                "distanceMeters": 14,
            })

    # Build 2D Lineup Matrices + BoxScore with SofaScore ratings
    box_score: list[dict[str, Any]] = []
    match_contributions: list[dict[str, Any]] = []

    def _build_side(
        side_block: dict[str, Any],
        tid: str,
        tname: str,
        tlogo: str,
        team_goals: int,
        opp_goals: int,
        team_xg: float,
        opp_xg: float,
        team_stats: dict[str, float],
    ) -> tuple[str, list[list[dict[str, Any]]]]:
        formation = str(side_block.get("formation") or "4-4-2")
        init_rows = side_block.get("initialLineup") or []
        matrix: list[list[dict[str, Any]]] = []
        seen_side_pids: set[str] = set()
        slot_counter = 0

        total_passes = float(team_stats.get("Total passes") or 0)
        succ_passes = float(team_stats.get("Successful passes") or 0)
        team_pass_pct = round((succ_passes / total_passes) * 100, 1) if total_passes > 0 else 78.0

        def _score_and_append(pid: str, is_starter: bool, mins: int) -> dict[str, Any]:
            nonlocal slot_counter
            slot_counter += 1
            pi = p_info[pid]
            acc = _get_ev_acc(pid)
            sh_i = player_shots.get(pid)
            rating = _compute_sofascore_match_rating(
                api_mid=mid,
                player_id=pid,
                slot_idx=slot_counter,
                pos_group=pi["positionGroup"],
                mins_played=mins,
                is_starter=is_starter,
                open_goals=int(acc["open_goals"]),
                pen_goals=int(acc["pen_goals"]),
                own_goals=int(acc["own_goals"]),
                assists=int(acc["assists"]),
                shot_info=sh_i,
                yellow_card=bool(acc["yc_flag"]),
                red_card=bool(acc["rc_flag"]),
                sub_min=acc["sub_out_min"],
                sent_off_min=acc["sent_off_min"],
                team_goals=team_goals,
                opp_goals=opp_goals,
                team_xg=team_xg,
                opp_xg=opp_xg,
                team_stats=team_stats,
            )
            goals_tot = int(acc["open_goals"]) + int(acc["pen_goals"])
            assists_tot = int(acc["assists"])
            p_xg = round(float((sh_i or {}).get("xg") or 0.0), 2)
            p_xa = round(assists_tot * 0.25 + (0.08 if pi["positionGroup"] in ("MF", "FW") else 0.0), 2)
            p_shots = int((sh_i or {}).get("total") or 0)
            box_score.append({
                "playerId": pid,
                "playerName": pi["name"],
                "clubId": tid,
                "clubName": tname,
                "position": pi["positionMain"],
                "minutesPlayed": mins,
                "goals": goals_tot,
                "assists": assists_tot,
                "shots": p_shots,
                "xG": p_xg,
                "xA": p_xa,
                "keyPasses": int(assists_tot + (1 if pi["positionGroup"] == "MF" and mins >= 60 else 0)),
                "passAccuracy": team_pass_pct,
                "matchRating": rating,
            })
            match_contributions.append({
                "playerId": pid,
                "name": pi["name"],
                "fullName": pi["fullName"],
                "shirtNumber": pi["shirtNumber"],
                "teamId": tid,
                "teamName": tname,
                "teamLogo": tlogo,
                "positionMain": pi["positionMain"],
                "positionGroup": pi["positionGroup"],
                "minutesPlayed": mins,
                "goals": goals_tot,
                "assists": assists_tot,
                "xG": p_xg,
                "xA": p_xa,
                "shots": p_shots,
                "yellowCards": int(acc["yc"]),
                "redCards": int(acc["rc"]),
                "matchRating": rating,
                "round": rnd,
                "date": date_str,
                "matchId": str(mid),
                "scoreLabel": f"{hs}-{as_}",
                "opponentId": aid if tid == hid else hid,
                "opponentName": aname if tid == hid else hname,
                "opponentLogo": alogo if tid == hid else hlogo,
                "isHome": tid == hid,
            })
            return {
                "playerId": pid,
                "name": pi["name"],
                "shirtNumber": pi["shirtNumber"],
                "position": pi["positionMain"],
                "positionGroup": pi["positionGroup"],
                "matchRating": rating,
                "yellowCard": bool(acc["yc_flag"]),
                "redCard": bool(acc["rc_flag"]),
                "goals": goals_tot,
                "assists": assists_tot,
                "substitutedOut": acc["sub_out_min"] is not None,
            }

        for row in init_rows:
            if not isinstance(row, list):
                continue
            out_row: list[dict[str, Any]] = []
            for node in row:
                if not isinstance(node, dict) or not node.get("name"):
                    continue
                pid = _register(node.get("id"), str(node["name"]), tid, tname, tlogo, str(node.get("position") or "Midfielder"), int(node.get("number") or 0))
                if not pid or pid in seen_side_pids:
                    continue
                seen_side_pids.add(pid)
                acc = _get_ev_acc(pid)
                end_m = acc["sent_off_min"] or acc["sub_out_min"] or 90
                out_row.append(_score_and_append(pid, True, max(1, min(90, int(end_m)))))
            if out_row:
                matrix.append(out_row)

        # Played substitutes
        for node in side_block.get("substitutes") or []:
            if not isinstance(node, dict) or not node.get("name"):
                continue
            pid = _register(node.get("id"), str(node["name"]), tid, tname, tlogo, str(node.get("position") or "Midfielder"), int(node.get("number") or 0))
            if not pid or pid in seen_side_pids:
                continue
            acc = per_p_ev.get(pid)
            if acc and (acc["sub_in_min"] is not None or acc["open_goals"] or acc["pen_goals"] or acc["assists"] or acc["yc_flag"] or acc["rc_flag"] or pid in player_shots):
                seen_side_pids.add(pid)
                start_m = int(acc["sub_in_min"]) if acc["sub_in_min"] is not None else 68
                end_m = int(acc["sent_off_min"] or acc["sub_out_min"] or 90)
                _score_and_append(pid, False, max(1, min(90, end_m - start_m)))

        # Fallback if lineup matrix was empty (construct box score from events + shots)
        if not matrix:
            for pid, pi in list(p_info.items()):
                if pi["teamId"] != tid or pid in seen_side_pids:
                    continue
                acc = per_p_ev.get(pid)
                if acc or pid in player_shots:
                    seen_side_pids.add(pid)
                    mins = 75 if (acc and acc["sub_in_min"] is None) else 30
                    _score_and_append(pid, bool(not acc or acc["sub_in_min"] is None), mins)

        return formation, matrix

    h_form, h_matrix = _build_side(lineup_h_block, hid, hname, hlogo, hs, as_, h_xg, a_xg, h_stats_map)
    a_form, a_matrix = _build_side(lineup_a_block, aid, aname, alogo, as_, hs, a_xg, h_xg, a_stats_map)

    main_embed = hl_clips[0]["embedUrl"] if hl_clips else ""
    main_img = hl_clips[0].get("imgUrl", "") if hl_clips else ""

    match_doc: dict[str, Any] = {
        "id": str(mid),
        "round": rnd,
        "season": "2026/27",
        "date": date_str,
        "kickoffTime": ko_str,
        "venue": str(venue_obj.get("name") or f"{hname} Stadyumu"),
        "attendance": cap_int,
        "referee": _format_referee_name(ref_obj.get("name")),
        "forecast": _format_forecast_tr(fc_obj),
        "homeClubId": hid,
        "homeClubName": hname,
        "homeLogo": hlogo,
        "awayClubId": aid,
        "awayClubName": aname,
        "awayLogo": alogo,
        "homeScore": hs,
        "awayScore": as_,
        "halfTimeScore": f"{ht_home_goals}-{ht_away_goals}",
        "stats": gold_stats,
        "initialLineup": {
            "homeFormation": h_form,
            "awayFormation": a_form,
            "home": h_matrix,
            "away": a_matrix,
        },
        "boxScore": box_score,
        "events": gold_events,
        "shots": gold_shots,
        "highlightEmbedUrl": main_embed,
        "highlightImgUrl": main_img,
        "highlightClips": hl_clips,
    }
    return match_doc, match_contributions


def harvest_single_league(
    league: dict[str, Any],
    client: HighlightlyClient,
    reserve_quota: int = 20,
    *,
    refresh_feeds: bool = True,
    harvest_details: bool = True,
    upsert_only_if_updated: bool = False,
    push_all_matches: bool = False,
) -> dict[str, Any]:
    """Belirtilen ligin puan durumu, fikstür, özetler, Phase-2 maç detayları, kulüp/oyuncu profilleri ve Altın 11'ini üretir."""
    lid = str(league["id"])
    slug = str(league["slug"])
    season = str(league.get("season") or "2026")

    meta_raw = _read_cached_only(client, "leagues", f"league_{lid}")
    if meta_raw is None and refresh_feeds and not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
        meta_raw = client.get(f"/leagues/{lid}", cache_group="leagues", cache_name=f"league_{lid}")
    meta_items = unwrap_data(meta_raw)
    if meta_items and isinstance(meta_items[0], dict):
        m0 = meta_items[0]
        if m0.get("logo"):
            league = {**league, "logo": m0["logo"]}
        cty = m0.get("country") if isinstance(m0.get("country"), dict) else {}
        if cty.get("logo"):
            league = {**league, "flag": cty["logo"]}

    if refresh_feeds:
        standings_raw = (
            client.get(
                "/standings",
                params={"leagueId": lid, "season": season},
                cache_group="standings",
                cache_name=f"standings_{lid}_{season}",
                force_refresh=True,
            )
            if (not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota)
            else _read_cached_only(client, "standings", f"standings_{lid}_{season}", {"leagueId": lid, "season": season})
        )
    else:
        standings_raw = _read_cached_only(client, "standings", f"standings_{lid}_{season}", {"leagueId": lid, "season": season})

    matches_list: list[dict[str, Any]] = []
    if refresh_feeds and not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
        p0 = client.get(
            "/matches",
            params={"leagueId": lid, "season": season},
            cache_group="matches",
            cache_name=f"matches_{lid}_{season}",
            force_refresh=True,
        )
        matches_list.extend(m for m in unwrap_data(p0) if isinstance(m, dict))
        total_count = int((p0.get("pagination") or {}).get("totalCount") or 0) if isinstance(p0, dict) else 0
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
        p0 = _read_cached_only(client, "matches", f"matches_{lid}_{season}", {"leagueId": lid, "season": season})
        matches_list.extend(m for m in unwrap_data(p0) if isinstance(m, dict))
        for offset in (100, 200, 300, 400):
            p_off = _read_cached_only(client, "matches", f"matches_{lid}_{season}_offset{offset}", {"leagueId": lid, "season": season, "offset": offset})
            chunk = [m for m in unwrap_data(p_off) if isinstance(m, dict)]
            if not chunk:
                break
            matches_list.extend(chunk)

    if refresh_feeds and not client.budget_stopped and client.total_remaining_safe_quota() > reserve_quota:
        highlights_raw = client.get(
            "/highlights",
            params={"leagueId": lid, "season": season},
            cache_group="highlights",
            cache_name=f"highlights_{lid}_{season}",
            force_refresh=True,
        )
    else:
        highlights_raw = _read_cached_only(client, "highlights", f"highlights_{lid}_{season}", {"leagueId": lid, "season": season})

    matches_by_id: dict[int, dict[str, Any]] = {}
    for m in matches_list:
        if m.get("id") is not None:
            matches_by_id[int(m["id"])] = m

    finished_matches = sorted(
        (m for m in matches_by_id.values() if (m.get("state") or {}).get("description") == "Finished"),
        key=lambda m: str(m.get("date") or ""),
        reverse=True,
    )
    details_dir = BRONZE_DIR / "match_details"
    lineups_dir = BRONZE_DIR / "lineups"

    newly_harvested_mids: set[int] = set()
    if harvest_details:
        for m in finished_matches:
            if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
                break
            mid = int(m["id"])
            has_d = (details_dir / f"match_{mid}.json").exists()
            has_l = (lineups_dir / f"lineup_{mid}.json").exists()
            if not has_d:
                client.get(f"/matches/{mid}", cache_group="match_details", cache_name=f"match_{mid}")
                newly_harvested_mids.add(mid)
            if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
                break
            if not has_l:
                client.get(f"/lineups/{mid}", cache_group="lineups", cache_name=f"lineup_{mid}")
                newly_harvested_mids.add(mid)

    harvested_count = len(newly_harvested_mids)
    should_build_and_push = (not upsert_only_if_updated) or harvested_count > 0 or push_all_matches

    # Highlights index
    hl_clips_by_mid: dict[int, list[dict[str, str]]] = {}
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
        title = str(item.get("title") or "Maç Özeti").strip()
        img = str(item.get("imgUrl") or "").strip()
        cat = str(item.get("category") or "match-highlights").strip()
        if mid:
            bucket = hl_clips_by_mid.setdefault(mid, [])
            if not any(x["embedUrl"] == embed for x in bucket):
                bucket.append({"title": title, "embedUrl": embed, "url": url, "imgUrl": img, "category": cat})
        if len(featured_highlights) < 12:
            featured_highlights.append({"matchId": str(mid) if mid else "", "title": title, "url": url, "embedUrl": embed, "imgUrl": img})

    # Form badges (chronological oldest -> newest)
    form_by_team: dict[str, list[str]] = {}
    for m in reversed(finished_matches):
        st = m.get("state") or {}
        parts = [s.strip() for s in str(((st.get("score") or {}).get("current")) or "").split("-")]
        if len(parts) != 2 or not parts[0].isdigit() or not parts[1].isdigit():
            continue
        hs, as_ = int(parts[0]), int(parts[1])
        hid = str((m.get("homeTeam") or {}).get("id") or "")
        aid = str((m.get("awayTeam") or {}).get("id") or "")
        if hid:
            form_by_team.setdefault(hid, []).append("W" if hs > as_ else "L" if hs < as_ else "D")
        if aid:
            form_by_team.setdefault(aid, []).append("W" if as_ > hs else "L" if as_ < hs else "D")
    for tid in list(form_by_team.keys()):
        form_by_team[tid] = form_by_team[tid][-5:]

    standings_rows = _extract_standings_rows(standings_raw, form_by_team)
    standings_by_tid = {r["teamId"]: r for r in standings_rows if r.get("teamId")}

    # Phase-2 full aggregation across all finished matches
    players_acc: dict[str, dict[str, Any]] = {}
    clubs_matches: dict[str, list[dict[str, Any]]] = {}
    team_meta_by_tid: dict[str, tuple[str, str]] = {}
    round_contribs: dict[int, list[dict[str, Any]]] = {}
    recent_finished: list[dict[str, Any]] = []
    upcoming_matches: list[dict[str, Any]] = []
    match_docs_to_push: list[tuple[str, str]] = []
    detailed_count = 0
    max_finished_round = 0

    for m in finished_matches:
        mid = int(m["id"])
        rnd = _parse_round_num(m.get("round"))
        if rnd > max_finished_round:
            max_finished_round = rnd
        st = m.get("state") or {}
        parts = [s.strip() for s in str(((st.get("score") or {}).get("current")) or "").split("-")]
        hs = int(parts[0]) if len(parts) == 2 and parts[0].isdigit() else 0
        as_ = int(parts[1]) if len(parts) == 2 and parts[1].isdigit() else 0
        ht = m.get("homeTeam") or {}
        at = m.get("awayTeam") or {}
        hid, hname, hlogo = str(ht.get("id") or ""), _fix_mojibake(str(ht.get("name") or "")), str(ht.get("logo") or "")
        aid, aname, alogo = str(at.get("id") or ""), _fix_mojibake(str(at.get("name") or "")), str(at.get("logo") or "")
        if hid and hname:
            team_meta_by_tid[hid] = (hname, hlogo or team_meta_by_tid.get(hid, ("", ""))[1])
        if aid and aname:
            team_meta_by_tid[aid] = (aname, alogo or team_meta_by_tid.get(aid, ("", ""))[1])
        date_str, ko_str = _format_tsi_parts(str(m.get("date") or ""))
        clips = hl_clips_by_mid.get(mid, [])

        detail = _read_cached_match_detail(mid)
        has_details = detail is not None
        goal_notes: list[dict[str, str]] = []

        if detail:
            detailed_count += 1
            lineup = _read_cached_lineup(mid)
            match_doc, contribs = _process_match_detail_phase2(
                mid=mid,
                rnd=rnd,
                date_str=date_str,
                ko_str=ko_str,
                hs=hs,
                as_=as_,
                ht_obj=ht,
                at_obj=at,
                detail=detail,
                lineup=lineup,
                hl_clips=clips,
            )
            if push_all_matches or mid in newly_harvested_mids:
                match_docs_to_push.append((f"league:{slug}:match:{mid}", json.dumps(match_doc, ensure_ascii=False)))

            for ev in match_doc["events"]:
                if ev.get("type") == "goal" and len(goal_notes) < 6:
                    goal_notes.append({"playerName": ev["playerName"], "minute": str(ev["minute"]), "teamName": hname if ev["clubId"] == hid else aname})

            for ct in contribs:
                pid = ct["playerId"]
                rec = players_acc.setdefault(
                    pid,
                    {
                        "playerId": pid,
                        "name": ct["name"],
                        "fullName": ct["fullName"],
                        "shirtNumber": ct["shirtNumber"],
                        "teamId": ct["teamId"],
                        "teamName": ct["teamName"],
                        "teamLogo": ct["teamLogo"],
                        "positionMain": ct["positionMain"],
                        "positionGroup": ct["positionGroup"],
                        "gamesPlayed": 0,
                        "minutesPlayed": 0,
                        "goals": 0,
                        "assists": 0,
                        "xG": 0.0,
                        "xA": 0.0,
                        "shots": 0,
                        "yellowCards": 0,
                        "redCards": 0,
                        "_r_sum": 0.0,
                        "_r_w": 0.0,
                        "matchLog": [],
                    },
                )
                # Keep newest club assignment (finished_matches is sorted newest-first)
                rec["gamesPlayed"] += 1
                rec["minutesPlayed"] += int(ct["minutesPlayed"])
                rec["goals"] += int(ct["goals"])
                rec["assists"] += int(ct["assists"])
                rec["xG"] += float(ct.get("xG") or 0.0)
                rec["xA"] += float(ct.get("xA") or 0.0)
                rec["shots"] += int(ct.get("shots") or 0)
                rec["yellowCards"] += int(ct["yellowCards"])
                rec["redCards"] += int(ct["redCards"])
                w = max(0.25, float(ct["minutesPlayed"]) / 90.0)
                rec["_r_sum"] += float(ct["matchRating"]) * w
                rec["_r_w"] += w
                if ct["shirtNumber"] and not rec["shirtNumber"]:
                    rec["shirtNumber"] = ct["shirtNumber"]
                if len(rec["fullName"]) < len(ct["fullName"]) and "." not in ct["fullName"]:
                    rec["fullName"] = ct["fullName"]
                    rec["name"] = ct["name"]
                rec["matchLog"].append({
                    "matchId": ct["matchId"],
                    "round": ct["round"],
                    "date": ct["date"],
                    "opponentId": ct["opponentId"],
                    "opponentName": ct["opponentName"],
                    "opponentLogo": ct["opponentLogo"],
                    "isHome": ct["isHome"],
                    "score": ct["scoreLabel"],
                    "minutesPlayed": ct["minutesPlayed"],
                    "goals": ct["goals"],
                    "assists": ct["assists"],
                    "yellowCards": ct["yellowCards"],
                    "redCards": ct["redCards"],
                    "matchRating": ct["matchRating"],
                })
                if rnd > 0 and (ct["minutesPlayed"] >= 20 or ct["goals"] > 0 or ct["assists"] > 0):
                    round_contribs.setdefault(rnd, []).append({
                        "playerId": pid,
                        "name": ct["name"],
                        "shirtNumber": ct["shirtNumber"],
                        "teamId": ct["teamId"],
                        "teamName": ct["teamName"],
                        "teamLogo": ct["teamLogo"],
                        "positionMain": ct["positionMain"],
                        "positionGroup": ct["positionGroup"],
                        "weekRating": ct["matchRating"],
                        "weekGoals": ct["goals"],
                        "weekAssists": ct["assists"],
                        "matchId": ct["matchId"],
                        "scoreLabel": ct["scoreLabel"],
                    })

        if hid:
            clubs_matches.setdefault(hid, []).append({
                "id": str(mid),
                "round": rnd,
                "date": date_str,
                "kickoffTime": ko_str,
                "isHome": True,
                "opponentId": aid,
                "opponentName": aname,
                "opponentLogo": alogo,
                "homeScore": hs,
                "awayScore": as_,
                "result": "W" if hs > as_ else "L" if hs < as_ else "D",
                "hasDetails": has_details,
            })
        if aid:
            clubs_matches.setdefault(aid, []).append({
                "id": str(mid),
                "round": rnd,
                "date": date_str,
                "kickoffTime": ko_str,
                "isHome": False,
                "opponentId": hid,
                "opponentName": hname,
                "opponentLogo": hlogo,
                "homeScore": hs,
                "awayScore": as_,
                "result": "W" if as_ > hs else "L" if as_ < hs else "D",
                "hasDetails": has_details,
            })

        if len(recent_finished) < 36:
            recent_finished.append({
                "id": mid,
                "round": rnd,
                "date": date_str,
                "kickoffTime": ko_str,
                "homeTeamId": hid,
                "homeName": hname,
                "homeLogo": hlogo,
                "awayTeamId": aid,
                "awayName": aname,
                "awayLogo": alogo,
                "homeScore": hs,
                "awayScore": as_,
                "hasDetails": has_details,
                "highlightUrl": clips[0]["url"] if clips else None,
                "goalScorers": goal_notes,
            })

    for m in sorted(
        (m for m in matches_by_id.values() if (m.get("state") or {}).get("description") != "Finished"),
        key=lambda m: str(m.get("date") or ""),
    ):
        mid = int(m["id"])
        rnd = _parse_round_num(m.get("round"))
        st = m.get("state") or {}
        parts = [s.strip() for s in str(((st.get("score") or {}).get("current")) or "").split("-")]
        hs = int(parts[0]) if len(parts) == 2 and parts[0].isdigit() else None
        as_ = int(parts[1]) if len(parts) == 2 and parts[1].isdigit() else None
        ht = m.get("homeTeam") or {}
        at = m.get("awayTeam") or {}
        date_str, ko_str = _format_tsi_parts(str(m.get("date") or ""))
        if len(upcoming_matches) < 25:
            upcoming_matches.append({
                "id": mid,
                "round": rnd,
                "date": date_str,
                "kickoffTime": ko_str,
                "homeTeamId": str(ht.get("id") or ""),
                "homeName": _fix_mojibake(str(ht.get("name") or "")),
                "homeLogo": str(ht.get("logo") or ""),
                "awayTeamId": str(at.get("id") or ""),
                "awayName": _fix_mojibake(str(at.get("name") or "")),
                "awayLogo": str(at.get("logo") or ""),
                "state": str(st.get("description") or "Not started"),
                "homeScore": hs,
                "awayScore": as_,
            })

    # Finalize players dict + enrich from cached Bronze /players/{id} profiles & media_cache photos
    player_photos_cache: dict[str, Any] = (load_media_cache().get("player_photos") or {})
    players_out: dict[str, dict[str, Any]] = {}
    squads_by_tid: dict[str, list[dict[str, Any]]] = {}
    profiled_players_count = 0
    for pid, rec in players_acc.items():
        rw = float(rec.pop("_r_w", 0.0))
        rsum = float(rec.pop("_r_sum", 0.0))
        avg_r = round(rsum / rw, 2) if rw > 0 else 6.5
        rec["avgRating"] = avg_r
        rec["xG"] = round(float(rec.get("xG") or 0.0), 2)
        rec["xA"] = round(float(rec.get("xA") or 0.0), 2)
        rec["shots"] = int(rec.get("shots") or 0)

        raw_prof = _read_cached_player_profile(pid)
        if raw_prof:
            tmp: dict[str, Any] = {
                "id": pid,
                "fullName": rec["fullName"],
                "name": rec["name"],
                "clubId": rec["teamId"],
                "clubName": rec["teamName"],
                "positionMain": rec["positionMain"],
                "positionGroup": rec["positionGroup"],
            }
            _apply_real_player_profile(tmp, raw_prof, {}, {})
            if tmp.get("fullName"):
                rec["fullName"] = _fix_mojibake(str(tmp["fullName"])).strip()
            if tmp.get("name"):
                rec["name"] = _fix_mojibake(str(tmp["name"])).strip()
            if tmp.get("positionMain"):
                rec["positionMain"] = tmp["positionMain"]
            if tmp.get("positionGroup"):
                rec["positionGroup"] = tmp["positionGroup"]
            photo = raw_prof.get("logo") or raw_prof.get("photo") or raw_prof.get("image")
            if isinstance(photo, str) and photo.startswith("http"):
                rec["photoUrl"] = photo.strip()
            for field_key in ("age", "birthDate", "citizenship", "height", "foot", "contractExpiry", "currentMarketValueEur", "peakMarketValueEur"):
                val = tmp.get(field_key)
                if val not in (None, "", "—", 0):
                    rec[field_key] = _fix_mojibake(val) if isinstance(val, str) else val
            inj_obj = tmp.get("injuries")
            if isinstance(inj_obj, dict):
                anat = inj_obj.get("anatomyRegions") if isinstance(inj_obj.get("anatomyRegions"), dict) else {}
                syst = inj_obj.get("systemicRecords") if isinstance(inj_obj.get("systemicRecords"), list) else []
                total_missed = sum(int(r.get("missedGames") or 0) for r in anat.values() if isinstance(r, dict)) + sum(
                    int(s.get("missedGames") or 0) for s in syst if isinstance(s, dict)
                )
                rec["injuryRisk"] = "Yüksek" if total_missed >= 20 else ("Orta" if total_missed >= 6 else "Düşük")
            mv_hist = tmp.get("marketValueHistory")
            if isinstance(mv_hist, list) and mv_hist:
                rec["marketValueHistory"] = mv_hist[-12:]
            tr_list = tmp.get("transfers")
            if isinstance(tr_list, list) and tr_list:
                sorted_tr = sorted(
                    tr_list,
                    key=lambda t: str(t.get("transferDate") or ""),
                    reverse=True,
                )[:10]
                for t_row in sorted_tr:
                    if isinstance(t_row.get("from"), str):
                        t_row["from"] = _fix_mojibake(t_row["from"])
                    if isinstance(t_row.get("to"), str):
                        t_row["to"] = _fix_mojibake(t_row["to"])
                rec["transfers"] = sorted_tr
            if rec.get("photoUrl") or int(rec.get("currentMarketValueEur") or 0) > 0:
                profiled_players_count += 1

        if not rec.get("photoUrl"):
            cached_photo = player_photos_cache.get(pid)
            if isinstance(cached_photo, str) and cached_photo.startswith("http"):
                rec["photoUrl"] = cached_photo

        players_out[pid] = rec
        squad_entry: dict[str, Any] = {
            "playerId": pid,
            "name": rec["name"],
            "fullName": rec["fullName"],
            "shirtNumber": rec["shirtNumber"],
            "positionMain": rec["positionMain"],
            "positionGroup": rec["positionGroup"],
            "gamesPlayed": rec["gamesPlayed"],
            "minutesPlayed": rec["minutesPlayed"],
            "goals": rec["goals"],
            "assists": rec["assists"],
            "yellowCards": rec["yellowCards"],
            "redCards": rec["redCards"],
            "avgRating": avg_r,
        }
        if rec.get("photoUrl"):
            squad_entry["photoUrl"] = rec["photoUrl"]
        if rec.get("age"):
            squad_entry["age"] = rec["age"]
        if rec.get("currentMarketValueEur"):
            squad_entry["currentMarketValueEur"] = rec["currentMarketValueEur"]
        squads_by_tid.setdefault(rec["teamId"], []).append(squad_entry)

    # Finalize clubs dict
    clubs_out: dict[str, dict[str, Any]] = {}
    all_tids = set(standings_by_tid.keys()) | set(clubs_matches.keys()) | set(squads_by_tid.keys())
    for tid in all_tids:
        st_row = standings_by_tid.get(tid) or {}
        fallback_name, fallback_logo = team_meta_by_tid.get(tid, (tid, ""))
        squad = sorted(squads_by_tid.get(tid, []), key=lambda x: (-x["gamesPlayed"], -x["avgRating"]))
        total_mv = sum(int(p.get("currentMarketValueEur") or 0) for p in squad)
        clubs_out[tid] = {
            "teamId": tid,
            "teamName": st_row.get("teamName") or fallback_name,
            "teamLogo": st_row.get("teamLogo") or fallback_logo,
            "rank": st_row.get("rank", 0),
            "points": st_row.get("points", 0),
            "played": st_row.get("played", 0),
            "won": st_row.get("won", 0),
            "drawn": st_row.get("drawn", 0),
            "lost": st_row.get("lost", 0),
            "goalsFor": st_row.get("goalsFor", 0),
            "goalsAgainst": st_row.get("goalsAgainst", 0),
            "goalDifference": st_row.get("goalDifference", 0),
            "form": st_row.get("form", []),
            "totalMarketValueEur": total_mv,
            "squad": squad,
            "matches": clubs_matches.get(tid, []),
        }

    total_league_value_eur = sum(int(c.get("totalMarketValueEur") or 0) for c in clubs_out.values())

    # Leaders (Goals, Assists, Rating, Most Valuable, Top Performers)
    all_p_list = list(players_out.values())

    def _leader_row(p: dict[str, Any]) -> dict[str, Any]:
        row: dict[str, Any] = {
            "playerId": p["playerId"],
            "playerName": p["fullName"],
            "shirtNumber": p["shirtNumber"],
            "teamId": p["teamId"],
            "teamName": p["teamName"],
            "teamLogo": p["teamLogo"],
            "positionMain": p["positionMain"],
            "positionGroup": p["positionGroup"],
            "games": p["gamesPlayed"],
            "goals": p["goals"],
            "assists": p["assists"],
            "xG": p["xG"],
            "xA": p["xA"],
            "avgRating": p["avgRating"],
        }
        if p.get("photoUrl"):
            row["photoUrl"] = p["photoUrl"]
        if p.get("currentMarketValueEur"):
            row["currentMarketValueEur"] = int(p["currentMarketValueEur"])
        return row

    top_scorers = [
        _leader_row(p)
        for p in sorted(all_p_list, key=lambda x: (-x["goals"], -x["assists"], -x["avgRating"]))[:15]
        if p["goals"] > 0
    ]
    top_assisters = [
        _leader_row(p)
        for p in sorted(all_p_list, key=lambda x: (-x["assists"], -x["goals"], -x["avgRating"]))[:15]
        if p["assists"] > 0
    ]
    min_games_rated = max(2, min(4, len(round_contribs) // 2)) if round_contribs else 1
    rated_pool = [p for p in all_p_list if p["gamesPlayed"] >= min_games_rated] or all_p_list
    top_rated = [
        _leader_row(p)
        for p in sorted(rated_pool, key=lambda x: (-x["avgRating"], -(x["goals"] + x["assists"])))[:15]
    ]

    top_valued = [
        {
            "playerId": p["playerId"],
            "playerName": p["fullName"],
            "shirtNumber": p["shirtNumber"],
            **({"photoUrl": p["photoUrl"]} if p.get("photoUrl") else {}),
            "teamId": p["teamId"],
            "teamName": p["teamName"],
            "teamLogo": p["teamLogo"],
            "positionMain": p["positionMain"],
            "positionGroup": p["positionGroup"],
            "age": int(p.get("age") or 0),
            "injuryRisk": str(p.get("injuryRisk") or "Düşük"),
            "avgRating": p["avgRating"],
            "peakMarketValueEur": int(p.get("peakMarketValueEur") or p.get("currentMarketValueEur") or 0),
            "currentMarketValueEur": int(p["currentMarketValueEur"]),
            "goals": p["goals"],
            "assists": p["assists"],
            "games": p["gamesPlayed"],
            "xG": p["xG"],
        }
        for p in sorted(
            (x for x in all_p_list if int(x.get("currentMarketValueEur") or 0) > 0),
            key=lambda x: (-int(x.get("currentMarketValueEur") or 0), -x["avgRating"]),
        )[:10]
    ]

    top_performers = [
        {
            "playerId": p["playerId"],
            "playerName": p["fullName"],
            "shirtNumber": p["shirtNumber"],
            **({"photoUrl": p["photoUrl"]} if p.get("photoUrl") else {}),
            "teamId": p["teamId"],
            "teamName": p["teamName"],
            "teamLogo": p["teamLogo"],
            "positionMain": p["positionMain"],
            "positionGroup": p["positionGroup"],
            "games": p["gamesPlayed"],
            "minutesPlayed": p["minutesPlayed"],
            "goals": p["goals"],
            "assists": p["assists"],
            "xG": p["xG"],
            "xA": p["xA"],
            "avgRating": p["avgRating"],
        }
        for p in sorted(
            all_p_list,
            key=lambda x: (-(x["goals"] + x["assists"]), -x["avgRating"], -x["minutesPlayed"]),
        )[:10]
    ]

    # Dynamic TOTW per round (latest 12 rounds + SEASON)
    totw_by_round: dict[str, Any] = {}
    for rnd_key in sorted(round_contribs.keys(), reverse=True)[:12]:
        cands = sorted(round_contribs[rnd_key], key=lambda x: (-x["weekRating"], -x["weekGoals"], -x["weekAssists"]))
        for c in cands:
            p_photo = (players_out.get(c["playerId"]) or {}).get("photoUrl")
            if p_photo:
                c["photoUrl"] = p_photo
        picked = _pick_dynamic_totw(cands, max_per_club=4)
        if picked:
            totw_by_round[str(rnd_key)] = picked
    if rated_pool:
        season_cands = [
            {
                "playerId": p["playerId"],
                "name": p["name"],
                "shirtNumber": p["shirtNumber"],
                **({"photoUrl": p["photoUrl"]} if p.get("photoUrl") else {}),
                "teamId": p["teamId"],
                "teamName": p["teamName"],
                "teamLogo": p["teamLogo"],
                "positionMain": p["positionMain"],
                "positionGroup": p["positionGroup"],
                "weekRating": p["avgRating"],
                "weekGoals": p["goals"],
                "weekAssists": p["assists"],
                "matchId": "",
                "scoreLabel": "",
            }
            for p in sorted(rated_pool, key=lambda x: (-x["avgRating"], -(x["goals"] + x["assists"])))
        ]
        season_totw = _pick_dynamic_totw(season_cands, max_per_club=4)
        if season_totw:
            totw_by_round["SEASON"] = season_totw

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
        "playersCount": len(players_out),
        "profiledPlayersCount": profiled_players_count,
        "totalLeagueValueEur": total_league_value_eur,
        "standings": standings_rows,
        "recentMatches": recent_finished,
        "upcomingMatches": upcoming_matches,
        "topScorers": top_scorers,
        "topAssisters": top_assisters,
        "topRated": top_rated,
        "topValued": top_valued,
        "topPerformers": top_performers,
        "totwByRound": totw_by_round,
        "highlights": featured_highlights,
    }

    if should_build_and_push:
        turso = TursoClient()
        if turso.enabled:
            core_items = [
                (f"league:{slug}:summary", json.dumps(summary_payload, ensure_ascii=False)),
                (f"league:{slug}:clubs", json.dumps(clubs_out, ensure_ascii=False)),
                (f"league:{slug}:players", json.dumps(players_out, ensure_ascii=False)),
            ]
            _upsert_gold_batch(turso, core_items + match_docs_to_push, batch_size=12)

    return {
        "slug": slug,
        "standings": len(standings_rows),
        "matches": len(matches_by_id),
        "finished": finished_total,
        "detailed": detailed_count,
        "players": len(players_out),
        "totw_rounds": len(totw_by_round),
        "pushed_matches": len(match_docs_to_push),
        "harvested_now": harvested_count,
        "api_requests": client.requests_made_this_run,
        "remaining_quota": client.total_remaining_safe_quota(),
    }


def harvest_secondary_player_profiles(
    client: HighlightlyClient,
    reserve_quota: int = 25,
    max_fetch: int = 120,
) -> int:
    """Artan günlük kota ile ikincil liglerdeki (önce Top 5) en etkili oyuncuların /players/{id} profillerini çeker."""
    turso = TursoClient()
    if not turso.enabled:
        return 0

    priority_order = ("premier-league", "la-liga", "bundesliga", "serie-a", "ligue-1")
    all_sec = get_enabled_leagues(include_primary=False)
    all_sec.sort(key=lambda lg: (priority_order.index(lg["slug"]) if lg["slug"] in priority_order else 99))

    players_dir = BRONZE_DIR / "players"
    fetched_total = 0
    seen_raw_ids: set[str] = set()

    for lg in all_sec:
        if fetched_total >= max_fetch or client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
            break
        slug = str(lg["slug"])
        rows = turso.execute("SELECT payload_json FROM gold_datasets WHERE dataset_key = ?", [f"league:{slug}:players"])
        if not rows or not rows[0].get("payload_json"):
            continue
        try:
            pdata = json.loads(str(rows[0]["payload_json"]))
        except (TypeError, json.JSONDecodeError):
            continue
        if not isinstance(pdata, dict):
            continue

        ranked = sorted(
            pdata.values(),
            key=lambda p: (
                -(int(p.get("goals") or 0) + int(p.get("assists") or 0)),
                -float(p.get("avgRating") or 0.0),
                -int(p.get("gamesPlayed") or 0),
            ),
        )
        fetched_this_league = 0
        for p in ranked:
            if fetched_total >= max_fetch or client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
                break
            pid = str(p.get("playerId") or "")
            if not pid.startswith("hl-"):
                continue
            raw_id = pid[3:]
            if not raw_id.isdigit() or raw_id in seen_raw_ids:
                continue
            if (players_dir / f"player_{raw_id}.json").exists():
                continue
            seen_raw_ids.add(raw_id)
            client.get(
                f"/players/{raw_id}",
                cache_group="players",
                cache_name=f"player_{raw_id}",
                force_refresh=False,
            )
            fetched_total += 1
            fetched_this_league += 1

        if fetched_this_league > 0:
            harvest_single_league(
                lg,
                client,
                reserve_quota=reserve_quota,
                refresh_feeds=False,
                harvest_details=False,
                push_all_matches=False,
            )

    return fetched_total


def harvest_enabled_secondary_leagues(
    client: HighlightlyClient,
    reserve_quota: int = 35,
) -> list[dict[str, Any]]:
    """2 aşamalı kuyruk: Önce tüm aktif liglerin puan/fikstür/özetlerini yeniler, sonra artan kotayla maç detaylarını doldurur."""
    leagues = get_enabled_leagues(include_primary=False)
    by_slug: dict[str, dict[str, Any]] = {}

    for lg in leagues:
        if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
            break
        res1 = harvest_single_league(lg, client, reserve_quota=reserve_quota, refresh_feeds=True, harvest_details=False)
        by_slug[lg["slug"]] = res1

    for lg in leagues:
        if client.budget_stopped or client.total_remaining_safe_quota() <= reserve_quota:
            break
        res2 = harvest_single_league(lg, client, reserve_quota=reserve_quota, refresh_feeds=False, harvest_details=True, upsert_only_if_updated=True)
        by_slug[lg["slug"]] = res2

    return [by_slug[lg["slug"]] for lg in leagues if lg["slug"] in by_slug]


def main() -> None:
    parser = argparse.ArgumentParser(description="LigaMetric Çoklu Lig Phase-2 Veri Toplayıcı")
    parser.add_argument("--slug", type=str, default="premier-league", help="İndirilecek ikincil lig slug'ı")
    parser.add_argument("--all-enabled", action="store_true", help="Tüm etkin ikincil ligleri indir")
    parser.add_argument("--rebuild-only", action="store_true", help="0 API isteği ile yerel Bronze'dan Phase-2 Turso Gold verilerini yeniden üret")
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
                push_all_matches=True,
            )
            for lg in targets
        ]
        print("[MultiLeague Phase-2] Rebuild Özet (0 API):", json.dumps(res, ensure_ascii=False))
        return

    client = HighlightlyClient(max_requests_per_run=args.budget)
    if args.all_enabled:
        res = harvest_enabled_secondary_leagues(client, reserve_quota=args.reserve)
        print("[MultiLeague Phase-2] Özet:", json.dumps(res, ensure_ascii=False))
    else:
        lg = get_league_by_slug(args.slug)
        if not lg or lg.get("primary"):
            raise SystemExit(f"Geçerli bir ikincil lig bulunamadı: {args.slug}")
        res = harvest_single_league(lg, client, reserve_quota=args.reserve, push_all_matches=True)
        print("[MultiLeague Phase-2] Özet:", json.dumps(res, ensure_ascii=False))


if __name__ == "__main__":
    main()
