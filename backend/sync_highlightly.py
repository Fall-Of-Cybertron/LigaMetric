"""Highlightly Football API verilerini kademeli çekip web/src/data Gold JSON dosyalarıyla birleştiren hat."""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
from pathlib import Path
from typing import Any

from highlightly_client import BRONZE_DIR, HighlightlyClient

try:
    from turso_client import TursoClient
except ImportError:
    from backend.turso_client import TursoClient


ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT_DIR / "web"
GOLD_DIR = WEB_DIR / "src" / "data"

CLUB_ALIASES: dict[str, str] = {
    "galatasaray": "galatasaray",
    "fenerbahce": "fenerbahce",
    "besiktas": "besiktas",
    "trabzonspor": "trabzonspor",
    "samsunspor": "samsunspor",
    "eyupspor": "eyupspor",
    "goztepe": "goztepe",
    "basaksehir": "basaksehir",
    "istanbul basaksehir": "basaksehir",
    "rams basaksehir": "basaksehir",
    "kasimpasa": "kasimpasa",
    "sivasspor": "sivasspor",
    "konyaspor": "konyaspor",
    "rizespor": "rizespor",
    "caykur rizespor": "rizespor",
    "antalyaspor": "antalyaspor",
    "gaziantep": "gaziantep-fk",
    "gaziantep fk": "gaziantep-fk",
    "gazisehir gaziantep": "gaziantep-fk",
    "alanyaspor": "alanyaspor",
    "kayserispor": "kayserispor",
    "bodrum": "bodrum-fk",
    "bodrum fk": "bodrum-fk",
    "hatayspor": "hatayspor",
    "amed": "amed",
    "amed sk": "amed",
    "kocaelispor": "kocaelispor",
    "kocaelispor fk": "kocaelispor",
    "yeni corumspor": "corumspor",
    "corum fk": "corumspor",
    "erzurum bb": "erzurumspor",
    "erzurumspor fk": "erzurumspor",
    "genclerbirligi": "genclerbirligi",
}

NEW_CLUB_DEFAULTS: dict[str, dict[str, Any]] = {
    "amed": {
        "name": "Amed SK",
        "shortName": "AMD",
        "primaryColor": "#15803D",
        "accentColor": "#DC2626",
        "city": "Diyarbakır",
        "stadium": "Diyarbakır Stadyumu",
        "coach": "Servet Çetin",
        "founded": 1972,
        "playStyle": "Dikine Baskı",
    },
    "kocaelispor": {
        "name": "Kocaelispor FK",
        "shortName": "KOC",
        "primaryColor": "#16A34A",
        "accentColor": "#111827",
        "city": "Kocaeli",
        "stadium": "Yıldız Entegre Kocaeli",
        "coach": "Ertuğrul Sağlam",
        "founded": 1966,
        "playStyle": "Dikine Baskı",
    },
    "corumspor": {
        "name": "Çorum FK",
        "shortName": "ÇOR",
        "primaryColor": "#DC2626",
        "accentColor": "#111827",
        "city": "Çorum",
        "stadium": "Çorum Şehir Stadyumu",
        "coach": "Serkan Özbalta",
        "founded": 1997,
        "playStyle": "Uzun Top / Geçiş",
    },
    "erzurumspor": {
        "name": "Erzurumspor FK",
        "shortName": "ERZ",
        "primaryColor": "#1D4ED8",
        "accentColor": "#FFFFFF",
        "city": "Erzurum",
        "stadium": "Kazım Karabekir",
        "coach": "Hakan Kutlu",
        "founded": 2005,
        "playStyle": "Uzun Top / Geçiş",
    },
    "genclerbirligi": {
        "name": "Gençlerbirliği",
        "shortName": "GB",
        "primaryColor": "#B91C1C",
        "accentColor": "#111827",
        "city": "Ankara",
        "stadium": "Eryaman Stadyumu",
        "coach": "Recep Karatepe",
        "founded": 1923,
        "playStyle": "Kısır Pas",
    },
}

ANATOMY_REGIONS = [
    "head", "shoulder", "chest_ribs", "arm_wrist", "groin",
    "thigh_front", "hamstring", "knee", "calf", "ankle_foot", "back", "other",
]

STAT_META_BY_NAME: dict[str, tuple[str, str, str, str]] = {
    "Possession": ("possession", "Topla Oynama (%)", "Genel & Topla Oynama", "%"),
    "Expected Goals": ("expected_goals", "Gol Beklentisi (xG)", "Hücum & xG", ""),
    "Expected Assists": ("expected_assists", "Asist Beklentisi (xA)", "Hücum & xG", ""),
    "Big Chances Created": ("big_chances", "Net Gol Pozisyonu", "Hücum & xG", ""),
    "Attacks": ("attacks", "Toplam Hücum", "Hücum & xG", ""),
    "Shots on target": ("shots_on_target", "İsabetli Şut", "Hücum & xG", ""),
    "Shots off target": ("shots_off_target", "İsabetsiz Şut", "Hücum & xG", ""),
    "Blocked shots": ("blocked_shots", "Engellenen Şut", "Hücum & xG", ""),
    "Shots within penalty area": ("shots_inside_box", "Ceza Sahası İçi Şut", "Hücum & xG", ""),
    "Shots outside penalty area": ("shots_outside_box", "Ceza Sahası Dışı Şut", "Hücum & xG", ""),
    "Shots accuracy": ("shots_accuracy", "Şut İsabet Oranı (%)", "Hücum & xG", "%"),
    "Total passes": ("total_passes", "Toplam Pas", "Pas & Kurulum", ""),
    "Successful passes": ("accurate_passes", "İsabetli Pas", "Pas & Kurulum", ""),
    "Failed passes": ("failed_passes", "Hatalı Pas", "Pas & Kurulum", ""),
    "Passes Into Final Third": ("final_third_passes", "3. Bölgeye Pas", "Pas & Kurulum", ""),
    "Key Passes": ("key_passes", "Kilit Pas", "Pas & Kurulum", ""),
    "Passes Own Half": ("passes_own_half", "Kendi Yarı Sahasında Pas", "Pas & Kurulum", ""),
    "Passes Opposition Half": ("passes_opp_half", "Rakip Yarı Sahada Pas", "Pas & Kurulum", ""),
    "Backward Passes": ("backward_passes", "Geri Pas", "Pas & Kurulum", ""),
    "Long Passes": ("long_passes", "Uzun Pas", "Pas & Kurulum", ""),
    "Successful Long Passes": ("long_balls", "İsabetli Uzun Pas", "Pas & Kurulum", ""),
    "Crosses": ("crosses", "Orta Denemesi", "Pas & Kurulum", ""),
    "Successful Crosses": ("crosses_accurate", "İsabetli Orta", "Pas & Kurulum", ""),
    "Dribbles": ("dribbles", "Çalım Denemesi", "Genel & Topla Oynama", ""),
    "Successful Dribbles": ("dribbles_completed", "Başarılı Çalım", "Genel & Topla Oynama", ""),
    "Aerial Duels": ("aerial_duels", "Hava Topu Mücadelesi", "Savunma & İkili Mücadele", ""),
    "Successful Aerial Duels": ("aerial_duels_won", "Kazanılan Hava Topu", "Savunma & İkili Mücadele", ""),
    "Tackles": ("tackles", "Top Çalma (Tackle)", "Savunma & İkili Mücadele", ""),
    "Successful Tackles": ("tackles_won", "Başarılı Top Çalma", "Savunma & İkili Mücadele", ""),
    "Interceptions": ("interceptions", "Pas Arası (Interception)", "Savunma & İkili Mücadele", ""),
    "Clearances": ("clearances", "Uzaklaştırma", "Savunma & İkili Mücadele", ""),
    "Goalkeeper saves": ("goalkeeper_saves", "Kaleci Kurtarışı", "Savunma & İkili Mücadele", ""),
    "Corners": ("corners", "Köşe Vuruşu", "Disiplin & Duran Top", ""),
    "Free Kicks": ("free_kicks", "Serbest Vuruş", "Disiplin & Duran Top", ""),
    "Throw-Ins": ("throw_ins", "Taç Atışı", "Disiplin & Duran Top", ""),
    "Goal Kicks": ("goal_kicks", "Kale Vuruşu", "Disiplin & Duran Top", ""),
    "Offsides": ("offsides", "Ofsayt", "Disiplin & Duran Top", ""),
    "Fouls": ("fouls", "Yapılan Faul", "Disiplin & Duran Top", ""),
    "Yellow cards": ("yellow_cards", "Sarı Kart", "Disiplin & Duran Top", ""),
    "Red cards": ("red_cards", "Kırmızı Kart", "Disiplin & Duran Top", ""),
}


def _fix_mojibake(text: str) -> str:
    """Latin-1 olarak yanlış okunmuş UTF-8 dizgilerini (ör. 'R. LuÃ\\xads') ve HTML entity ifadelerini (ör. '&apos;') düzeltir."""
    if not text:
        return text
    if any(ch in text for ch in ("Ã", "Ä", "Å")):
        try:
            text = text.encode("latin1").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    if "&" in text:
        text = html.unescape(text)
    return text


def normalize_name(text: str) -> str:
    text = _fix_mojibake(text)
    tr_map = str.maketrans("İIıŞşĞğÜüÖöÇçØøŁłĐđ", "iiissgguuooccoolldd")
    cleaned = text.replace("-", " ").replace("æ", "ae").replace("Æ", "Ae").translate(tr_map)
    cleaned = unicodedata.normalize("NFD", cleaned)
    cleaned = "".join(ch for ch in cleaned if unicodedata.category(ch) != "Mn")
    return " ".join(cleaned.lower().strip().split())


def resolve_club_id(api_team_name: str, clubs_by_norm: dict[str, str]) -> str | None:
    norm = normalize_name(api_team_name)
    if not norm:
        return None
    if norm in CLUB_ALIASES:
        return CLUB_ALIASES[norm]
    if norm in clubs_by_norm:
        return clubs_by_norm[norm]
    for alias, cid in CLUB_ALIASES.items():
        if alias in norm or norm in alias:
            return cid
    return None


def unwrap_data(payload: Any) -> list[Any]:
    if payload is None:
        return []
    if isinstance(payload, list):
        return payload
    if isinstance(payload, dict):
        if isinstance(payload.get("groups"), list):
            combined: list[Any] = []
            for grp in payload["groups"]:
                if isinstance(grp, dict) and isinstance(grp.get("standings"), list):
                    combined.extend(grp["standings"])
            if combined:
                return combined
        for key in ("data", "response", "leagues", "matches", "standings", "highlights"):
            val = payload.get(key)
            if isinstance(val, list):
                return val
        return [payload]
    return []


def find_super_lig_league_info(
    client: HighlightlyClient, country: str, name_hint: str
) -> tuple[int | str | None, str | None]:
    payload = client.get(
        "/leagues",
        params={"countryName": country},
        cache_group="leagues",
        cache_name=f"leagues_{country.lower()}",
    )
    items = unwrap_data(payload)
    if not items and payload is not None:
        payload = client.get("/leagues", cache_group="leagues", cache_name="leagues_all")
        items = unwrap_data(payload)

    hint_norm = normalize_name(name_hint)
    country_norm = normalize_name(country)

    for item in items:
        if not isinstance(item, dict):
            continue
        lname = normalize_name(str(item.get("name") or item.get("leagueName") or ""))
        c_obj = item.get("country") if isinstance(item.get("country"), dict) else {}
        cname = normalize_name(str(c_obj.get("name") or item.get("countryName") or ""))
        if ("super lig" in lname or hint_norm in lname) and (not cname or country_norm in cname or "turk" in cname):
            lid = item.get("id") or item.get("leagueId")
            seasons = item.get("seasons")
            latest_season: str | None = None
            if isinstance(seasons, list) and seasons:
                numeric_seasons = [
                    str(s.get("season") if isinstance(s, dict) else s)
                    for s in seasons
                    if (s.get("season") if isinstance(s, dict) else s) is not None
                ]
                if numeric_seasons:
                    latest_season = sorted(numeric_seasons)[-1]
            return lid, latest_season

    return None, None


def _ensure_club_exists(
    club_id: str,
    api_team_name: str,
    clubs_list: list[dict[str, Any]],
) -> dict[str, Any]:
    for c in clubs_list:
        if c["id"] == club_id:
            return c

    meta = NEW_CLUB_DEFAULTS.get(
        club_id,
        {
            "name": api_team_name,
            "shortName": api_team_name[:3].upper(),
            "primaryColor": "#1E293B",
            "accentColor": "#06B6D4",
            "city": "Türkiye",
            "stadium": f"{api_team_name} Stadyumu",
            "coach": "Teknik Direktör",
            "founded": 1965,
            "playStyle": "Uzun Top / Geçiş",
        },
    )

    new_club = {
        "id": club_id,
        "name": meta["name"],
        "shortName": meta["shortName"],
        "logo": meta["shortName"],
        "primaryColor": meta["primaryColor"],
        "accentColor": meta["accentColor"],
        "city": meta["city"],
        "stadium": meta["stadium"],
        "coach": meta["coach"],
        "founded": meta["founded"],
        "isSuperLig": True,
        "leagueName": "Trendyol Süper Lig",
        "totalMarketValueEur": 14500000,
        "averageAge": 26.2,
        "playStyle": meta["playStyle"],
        "goalsMinusXg": 0.4,
        "finalThirdPassIntensity": 57.5,
        "xGFor": 14.2,
        "xGAgainst": 13.8,
        "possessionAvg": 48.5,
        "ppda": 10.6,
        "squad": [],
        "fixtures": [],
    }
    clubs_list.append(new_club)
    return new_club


def _slugify_player(name: str, club_id: str) -> str:
    norm = normalize_name(name).replace(" ", "-").replace(".", "")
    clean = "".join(ch for ch in norm if ch.isalnum() or ch == "-")
    return f"{club_id}-{clean}" if clean else f"{club_id}-player"


POSITION_TR_MAP: dict[str, tuple[str, str]] = {
    "goalkeeper": ("Kaleci", "GK"),
    "centre-back": ("Stoper", "DF"),
    "center-back": ("Stoper", "DF"),
    "left-back": ("Sol Bek", "DF"),
    "right-back": ("Sağ Bek", "DF"),
    "defender": ("Defans", "DF"),
    "defensive midfield": ("Ön Libero", "MF"),
    "central midfield": ("Merkez Orta Saha", "MF"),
    "attacking midfield": ("On Numara", "MF"),
    "left midfield": ("Sol Orta Saha", "MF"),
    "right midfield": ("Sağ Orta Saha", "MF"),
    "midfield": ("Orta Saha", "MF"),
    "left winger": ("Sol Kanat", "FW"),
    "right winger": ("Sağ Kanat", "FW"),
    "centre-forward": ("Santrafor", "FW"),
    "center-forward": ("Santrafor", "FW"),
    "second striker": ("İkinci Forvet", "FW"),
    "striker": ("Forvet", "FW"),
    "forward": ("Forvet", "FW"),
}

COUNTRY_TR_MAP: dict[str, str] = {
    "albania": "Arnavutluk",
    "algeria": "Cezayir",
    "angola": "Angola",
    "argentina": "Arjantin",
    "armenia": "Ermenistan",
    "australia": "Avustralya",
    "austria": "Avusturya",
    "azerbaijan": "Azerbaycan",
    "belgium": "Belçika",
    "benin": "Benin",
    "bosnia-herzegovina": "Bosna-Hersek",
    "brazil": "Brezilya",
    "bulgaria": "Bulgaristan",
    "burkina faso": "Burkina Faso",
    "cameroon": "Kamerun",
    "canada": "Kanada",
    "cape verde": "Yeşil Burun Adaları",
    "chile": "Şili",
    "colombia": "Kolombiya",
    "congo": "Kongo",
    "cote d'ivoire": "Fildişi Sahili",
    "ivory coast": "Fildişi Sahili",
    "croatia": "Hırvatistan",
    "czech republic": "Çekya",
    "czechia": "Çekya",
    "dr congo": "Kongo DC",
    "denmark": "Danimarka",
    "ecuador": "Ekvador",
    "egypt": "Mısır",
    "england": "İngiltere",
    "finland": "Finlandiya",
    "france": "Fransa",
    "gabon": "Gabon",
    "gambia": "Gambiya",
    "georgia": "Gürcistan",
    "germany": "Almanya",
    "ghana": "Gana",
    "greece": "Yunanistan",
    "guinea": "Gine",
    "guinea-bissau": "Gine-Bissau",
    "hungary": "Macaristan",
    "iceland": "İzlanda",
    "iran": "İran",
    "iraq": "Irak",
    "ireland": "İrlanda",
    "israel": "İsrail",
    "italy": "İtalya",
    "jamaica": "Jamaika",
    "japan": "Japonya",
    "kazakhstan": "Kazakistan",
    "korea, south": "Güney Kore",
    "south korea": "Güney Kore",
    "kosovo": "Kosova",
    "madagascar": "Madagaskar",
    "mali": "Mali",
    "martinique": "Martinik",
    "mexico": "Meksika",
    "montenegro": "Karadağ",
    "morocco": "Fas",
    "netherlands": "Hollanda",
    "nigeria": "Nijerya",
    "north macedonia": "Kuzey Makedonya",
    "norway": "Norveç",
    "paraguay": "Paraguay",
    "peru": "Peru",
    "poland": "Polonya",
    "portugal": "Portekiz",
    "romania": "Romanya",
    "russia": "Rusya",
    "scotland": "İskoçya",
    "senegal": "Senegal",
    "serbia": "Sırbistan",
    "slovakia": "Slovakya",
    "slovenia": "Slovenya",
    "spain": "İspanya",
    "suriname": "Surinam",
    "sweden": "İsveç",
    "switzerland": "İsviçre",
    "the gambia": "Gambiya",
    "togo": "Togo",
    "tunisia": "Tunus",
    "turkey": "Türkiye",
    "türkiye": "Türkiye",
    "turkiye": "Türkiye",
    "ukraine": "Ukrayna",
    "united arab emirates": "Birleşik Arap Emirlikleri",
    "united states": "ABD",
    "usa": "ABD",
    "uruguay": "Uruguay",
    "uzbekistan": "Özbekistan",
    "venezuela": "Venezuela",
    "wales": "Galler",
}

INJURY_TR_MAP: dict[str, str] = {
    "abdominal problems": "Karın bölgesi problemi",
    "achilles tendon problems": "Aşil tendonu problemi",
    "adductor injury": "İç uyluk (addüktör) sakatlığı",
    "adductor pain": "İç uyluk (addüktör) ağrısı",
    "ankle injury": "Ayak bileği sakatlığı",
    "ankle ligament tear": "Ayak bileği bağ yırtığı",
    "ankle problems": "Ayak bileği problemi",
    "ankle sprain": "Ayak bileği burkulması",
    "ankle surgery": "Ayak bileği ameliyatı",
    "appendectomy": "Apandisit ameliyatı",
    "appendicitis": "Apandisit",
    "arthroscopy": "Artroskopi (eklem ameliyatı)",
    "back injury": "Bel / sırt sakatlığı",
    "back problems": "Bel / sırt problemi",
    "bone bruise": "Kemik ezilmesi",
    "bone edema": "Kemik ödemi",
    "bone splintering": "Kemik kırığı (parçalı)",
    "broken cheekbone": "Elmacık kemiği kırığı",
    "broken collarbone": "Köprücük kemiği kırığı",
    "broken fibula": "Fibula kemiği kırığı",
    "broken finger": "Parmak kırığı",
    "broken hand": "El kırığı",
    "broken jaw": "Çene kırığı",
    "broken nose bone": "Burun kemiği kırığı",
    "broken shoulder": "Omuz kırığı",
    "broken tibia": "Kaval kemiği kırığı",
    "broken toe": "Ayak parmağı kırığı",
    "bruise": "Ezilme / darbe",
    "bruise on ankle": "Ayak bileğinde ezilme",
    "bruised ribs": "Kaburga ezilmesi",
    "calf injury": "Baldır sakatlığı",
    "calf muscle tear": "Baldır kası yırtığı",
    "calf problems": "Baldır problemi",
    "calf stiffness": "Baldır kası sertliği",
    "calf strain": "Baldır gerilmesi",
    "capsular injury": "Eklem kapsülü sakatlığı",
    "capsular tear of ankle joint": "Ayak bileği eklem kapsülü yırtığı",
    "cartilage damage": "Kıkırdak hasarı",
    "cheekbone bruise": "Elmacık kemiği ezilmesi",
    "circulation problems": "Dolaşım problemi",
    "cold": "Soğuk algınlığı",
    "collateral ankle ligament tear": "Ayak bileği yan bağ yırtığı",
    "collateral ligament injury": "Yan bağ sakatlığı",
    "collateral ligament tear": "Yan bağ yırtığı",
    "combustion": "Yanık",
    "concussion": "Beyin sarsıntısı",
    "contracture": "Kas kasılması (kontraktür)",
    "corona virus": "Koronavirüs (COVID-19)",
    "cruciate ligament injury": "Çapraz bağ sakatlığı",
    "cruciate ligament strain": "Çapraz bağ gerilmesi",
    "cruciate ligament tear": "Çapraz bağ yırtığı",
    "dead leg": "Uylukta kas darbesi",
    "edema in the knee": "Dizde ödem",
    "elbow injury": "Dirsek sakatlığı",
    "eyebow fracture": "Kaş / göz çevresi kırığı",
    "facial injury": "Yüz sakatlığı",
    "femoral fracture": "Uyluk kemiği kırığı",
    "fever": "Yüksek ateş",
    "fitness": "Kondisyon eksikliği",
    "flu": "Grip",
    "food poisoning": "Gıda zehirlenmesi",
    "foot bruise": "Ayak ezilmesi",
    "foot injury": "Ayak sakatlığı",
    "forearm fracture": "Ön kol kırığı",
    "groin injury": "Kasık sakatlığı",
    "groin problems": "Kasık problemi",
    "groin strain": "Kasık gerilmesi",
    "groin surgery": "Kasık ameliyatı",
    "hamstring injury": "Arka adale (hamstring) sakatlığı",
    "hamstring muscle injury": "Arka adale (hamstring) kas sakatlığı",
    "hamstring strain": "Arka adale (hamstring) gerilmesi",
    "hand injury": "El sakatlığı",
    "head injury": "Baş sakatlığı",
    "heel injury": "Topuk sakatlığı",
    "herniated disc": "Bel fıtığı",
    "hip bruise": "Kalça ezilmesi",
    "hip injury": "Kalça sakatlığı",
    "hip problems": "Kalça problemi",
    "ill": "Hastalık",
    "infection": "Enfeksiyon",
    "inflammation": "İltihaplanma",
    "inflammation in the knee": "Dizde iltihaplanma",
    "inflammation in the spine": "Omurgada iltihaplanma",
    "inflammation of pubic bone": "Kasık kemiği iltihabı",
    "influenza": "Grip (İnfluenza)",
    "inguinal hernia": "Kasık fıtığı",
    "injury to abdominal muscles": "Karın kası sakatlığı",
    "injury to the ankle": "Ayak bileği sakatlığı",
    "inner knee ligament tear": "Diz iç yan bağ yırtığı",
    "inner ligament injury": "İç yan bağ sakatlığı",
    "inner ligament stretch of the knee": "Diz iç yan bağ esnemesi",
    "inner ligament tear in ankle joint": "Ayak bileği iç bağ yırtığı",
    "internal ligament strain": "İç bağ gerilmesi",
    "intestinal virus": "Bağırsak virüsü",
    "knee bruise": "Diz ezilmesi",
    "knee injury": "Diz sakatlığı",
    "knee problems": "Diz problemi",
    "knee surgery": "Diz ameliyatı",
    "knock": "Darbe",
    "left hip flexor problems": "Sol kalça fleksörü problemi",
    "leg injury": "Bacak sakatlığı",
    "ligament injury": "Bağ sakatlığı",
    "ligament stretching": "Bağ esnemesi",
    "lower leg fracture": "Alt bacak kırığı",
    "lumbago": "Bel ağrısı (lumbago)",
    "lumbar vertebra fracture": "Bel omuru kırığı",
    "meniscus damage": "Menisküs hasarı",
    "meniscus injury": "Menisküs sakatlığı",
    "meniscus tear": "Menisküs yırtığı",
    "metacarpal fracture": "El tarak kemiği kırığı",
    "metatarsal fracture": "Ayak tarak kemiği kırığı",
    "minor knock": "Hafif darbe",
    "muscle fatigue": "Kas yorgunluğu",
    "muscle fiber tear": "Kas lifi yırtığı",
    "muscle injury": "Kas sakatlığı",
    "muscle strain": "Kas gerilmesi",
    "muscle tear": "Kas yırtığı",
    "muscular problems": "Kas problemi",
    "neck injury": "Boyun sakatlığı",
    "nose surgery": "Burun ameliyatı",
    "outer ligament problems": "Dış yan bağ problemi",
    "outer ligament tear": "Dış yan bağ yırtığı",
    "partial muscle tear": "Kısmi kas yırtığı",
    "pneumonia": "Zatürre",
    "pneumothorax": "Akciğer sönmesi (pnömotoraks)",
    "pubalgia": "Pubalji (kasık ağrısı)",
    "pubic bone irritation": "Kasık kemiği tahrişi",
    "quarantine": "Karantina",
    "rest": "Dinlenme",
    "rib fracture": "Kaburga kırığı",
    "scaphoid fracture": "El bileği (skafoid) kemiği kırığı",
    "shin bruise": "Kaval bölgesi ezilmesi",
    "shin injury": "Kaval bölgesi sakatlığı",
    "shoulder injury": "Omuz sakatlığı",
    "sprain": "Burkulma",
    "stomach flu": "Mide gribi",
    "stomach problems": "Mide problemi",
    "strain": "Kas gerilmesi",
    "strain in the thigh and gluteal muscles": "Uyluk ve kalça kası gerilmesi",
    "stress reaction of the bone": "Kemik stres reaksiyonu",
    "surgery": "Ameliyat",
    "syndesmosis ligament tear": "Sindezmoz bağ yırtığı",
    "syndesmotic ligament tear": "Sindezmoz bağ yırtığı",
    "tear of the lateral meniscus": "Dış menisküs yırtığı",
    "tendon tear": "Tendon yırtığı",
    "tendonitis": "Tendinit (tendon iltihabı)",
    "thigh problems": "Uyluk (üst adale) problemi",
    "toe injury": "Ayak parmağı sakatlığı",
    "tonsillitis": "Bademcik iltihabı",
    "torn ankle ligaments": "Ayak bileği bağ yırtığı",
    "torn lateral ankle ligament": "Dış ayak bileği bağ yırtığı",
    "torn ligaments": "Bağ yırtığı",
    "torn muscle bundle": "Kas demeti yırtığı",
    "torn muscle fiber": "Kas lifi yırtığı",
    "torn muscle fiber in the adductor area": "İç uyluk (addüktör) kas lifi yırtığı",
    "torn thigh muscle": "Üst bacak (uyluk) kas yırtığı",
    "unknown": "Belirtilmemiş sakatlık",
    "virus": "Viral enfeksiyon",
}


def _translate_position(pos_raw: str) -> tuple[str, str]:
    clean = pos_raw.strip()
    hit = POSITION_TR_MAP.get(clean.lower())
    if hit:
        return hit
    p = clean.lower()
    if "goal" in p:
        return "Kaleci", "GK"
    if "def" in p or "back" in p:
        return "Defans", "DF"
    if "wing" in p or "forw" in p or "strik" in p or "att" in p:
        return "Forvet", "FW"
    return "Orta Saha", "MF"


def _map_pos(pos_raw: str) -> tuple[str, str]:
    return _translate_position(pos_raw)


def _translate_citizenship_tr(raw: Any) -> str:
    s = str(raw or "").strip()
    if not s or s == "—":
        return "—"
    out: list[str] = []
    for part in s.split(","):
        item = part.strip()
        if not item:
            continue
        out.append(COUNTRY_TR_MAP.get(item.lower(), item))
    return ", ".join(dict.fromkeys(out)) if out else "—"


def _translate_injury_reason_tr(reason: str) -> str:
    clean = reason.strip()
    if not clean:
        return "Belirtilmemiş sakatlık"
    exact = INJURY_TR_MAP.get(clean.lower())
    if exact:
        return exact
    low = clean.lower()
    body_map = (
        ("hamstring", "Arka adale"),
        ("ankle", "Ayak bileği"),
        ("knee", "Diz"),
        ("shoulder", "Omuz"),
        ("groin", "Kasık"),
        ("calf", "Baldır"),
        ("thigh", "Uyluk"),
        ("hip", "Kalça"),
        ("back", "Bel / sırt"),
        ("foot", "Ayak"),
        ("hand", "El"),
        ("wrist", "El bileği"),
        ("elbow", "Dirsek"),
        ("neck", "Boyun"),
        ("head", "Baş"),
        ("nose", "Burun"),
        ("rib", "Kaburga"),
        ("achilles", "Aşil tendonu"),
        ("cruciate", "Çapraz bağ"),
        ("meniscus", "Menisküs"),
        ("adductor", "Addüktör"),
        ("muscle", "Kas"),
        ("ligament", "Bağ"),
    )
    part_tr = next((tr for en, tr in body_map if en in low), "")
    if part_tr:
        if "surgery" in low or "operation" in low:
            return f"{part_tr} ameliyatı"
        if "fracture" in low or "broken" in low:
            return f"{part_tr} kırığı"
        if "tear" in low or "torn" in low or "rupture" in low:
            return f"{part_tr} yırtığı"
        if "strain" in low:
            return f"{part_tr} gerilmesi"
        if "sprain" in low:
            return f"{part_tr} burkulması"
        if "bruise" in low:
            return f"{part_tr} ezilmesi"
        if "problem" in low or "pain" in low:
            return f"{part_tr} problemi"
        if "injury" in low:
            return f"{part_tr} sakatlığı"
    return clean


def _shorten_name(full_name: str) -> str:
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return f"{parts[0][0]}. {' '.join(parts[1:])}"
    return full_name


def _parse_dmy_to_iso(raw: Any) -> str:
    """DD/MM/YYYY, DD.MM.YYYY veya İngilizce ay tarihini YYYY-MM-DD biçimine çevirir."""
    s = str(raw or "").strip()
    if not s or s in ("-", "—", "N/A"):
        return "—"
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", s):
        return s
    m = re.fullmatch(r"(\d{1,2})[./](\d{1,2})[./](\d{4})", s)
    if m:
        return f"{m.group(3)}-{m.group(2).zfill(2)}-{m.group(1).zfill(2)}"
    for fmt in ("%b %d, %Y", "%B %d, %Y"):
        try:
            return datetime.strptime(s, fmt).strftime("%Y-%m-%d")
        except ValueError:
            pass
    return "—"


def _compute_age_from_iso(iso_date: str) -> int:
    """YYYY-MM-DD doğum tarihinden güncel yaşı hesaplar."""
    if not iso_date or iso_date == "—":
        return 0
    try:
        bday = datetime.strptime(iso_date, "%Y-%m-%d").date()
    except ValueError:
        return 0
    today = datetime.now(timezone(timedelta(hours=3))).date()
    return max(0, (today.year - bday.year) - ((today.month, today.day) < (bday.month, bday.day)))


def _parse_height_cm(raw: Any) -> int:
    """Örn. '1,96 m' veya '185 cm' değerini santimetre tam sayıya çevirir."""
    if isinstance(raw, (int, float)) and raw > 0:
        return int(round(raw * 100)) if raw < 3 else int(round(raw))
    s = str(raw or "").replace("\xa0", " ").replace(",", ".").strip().lower()
    m = re.search(r"(\d+(?:\.\d+)?)", s)
    if not m:
        return 0
    val = float(m.group(1))
    if "cm" not in s and 0 < val < 3.0:
        return int(round(val * 100))
    return int(round(val)) if 120 <= val <= 230 else 0


def _parse_eur_amount(raw: Any) -> int:
    """Örn. '€1.00M' veya '€800.00K' değerini Euro tam sayıya çevirir."""
    if isinstance(raw, (int, float)):
        return max(0, int(round(raw)))
    s = str(raw or "").replace(",", ".").strip().lower()
    if not s or "free" in s or s in ("-", "—", "n/a", "?"):
        return 0
    m = re.search(r"(\d+(?:\.\d+)?)\s*(bn|b|m|k)?", s)
    if not m:
        return 0
    num = float(m.group(1))
    unit = m.group(2) or ""
    mult = {"bn": 1_000_000_000, "b": 1_000_000_000, "m": 1_000_000, "k": 1_000}.get(unit, 1)
    return int(round(num * mult))


def _map_foot(raw: Any) -> str:
    s = str(raw or "").strip().lower()
    if s in ("right", "sağ"):
        return "Sağ"
    if s in ("left", "sol"):
        return "Sol"
    if s in ("both", "two", "çift"):
        return "Çift"
    return "—"


def _map_transfer_type(raw: Any, fee_raw: Any) -> str:
    s = str(raw or "").strip().lower()
    f = str(fee_raw or "").strip().lower()
    if "loan" in s or "kiral" in s:
        return "Kiralık"
    if "youth" in s or "altyap" in s or "u19" in s or "u21" in s:
        return "Altyapı"
    if "free" in s or "free" in f or not fee_raw or fee_raw in ("-", "—"):
        return "Bedelsiz"
    return "Bonservis"


_INJURY_REGION_KEYWORDS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("knee", ("knee", "cruciate", "acl", "mcl", "lcl", "meniscus", "patella", "kneecap", "collateral ligament")),
    ("ankle_foot", ("ankle", "foot", "feet", "toe", "heel", "metatarsal", "plantar", "instep", "syndesmosis", "syndesmotic")),
    ("calf", ("calf", "achilles", "soleus", "shin", "tibia", "fibula", "gastrocnemius")),
    ("hamstring", ("hamstring", "biceps femoris")),
    ("thigh_front", ("thigh", "quadricep", "quadriceps", "rectus femoris", "dead leg")),
    ("groin", ("groin", "adductor", "pubalgia", "pubic", "hip", "pelvis", "abdomen", "abdominal", "hernia", "inguinal")),
    ("shoulder", ("shoulder", "collarbone", "clavicle", "acromioclavicular", "rotator cuff")),
    ("chest_ribs", ("rib", "ribs", "chest", "pneumothorax", "lung", "sternum", "heart")),
    ("back", ("back", "spine", "lumbar", "sciatica", "vertebra", "neck", "disc", "lumbago")),
    ("arm_wrist", ("arm", "forearm", "elbow", "wrist", "hand", "finger", "thumb", "scaphoid", "metacarpal")),
    ("head", ("head", "concussion", "nose", "jaw", "eye", "face", "facial", "cheek", "cheekbone", "skull", "tooth", "ear", "eardrum")),
)

_SYSTEMIC_ILLNESS_RE = re.compile(
    r"\b(?:ill|illness|flu|influenza|virus|viral|fever|cold|corona|covid|sick|infection|tonsillitis|pneumonia|appendicitis|malaria|gastroenteritis|angina|bronchitis|stomach|intestinal|quarantine|angina)\b"
)
_SYSTEMIC_FITNESS_RE = re.compile(r"\b(?:fitness|fatigue|tired|exhaustion)\b")
_SYSTEMIC_REST_RE = re.compile(r"\b(?:rest|knock-out rest)\b")


def _classify_injury_reason(reason: str) -> tuple[str | None, str]:
    """İngilizce sakatlık nedenini kelime sınırıyla anatomi bölgesine veya sistemik kategoriye ayırır."""
    low = reason.lower().strip()
    if not low:
        return "other", ""
    # Check anatomical regions first with exact word boundaries so substrings (e.g. 'ear' in 'tear'/'heart', 'ill' in 'achilles') never misclassify.
    for region_id, keywords in _INJURY_REGION_KEYWORDS:
        if any(re.search(rf"\b{re.escape(kw)}\b", low) for kw in keywords):
            return region_id, ""
    if _SYSTEMIC_ILLNESS_RE.search(low):
        return None, "Hastalık"
    if _SYSTEMIC_FITNESS_RE.search(low):
        return None, "Kondisyon"
    if _SYSTEMIC_REST_RE.search(low):
        return None, "Dinlenme"
    return "other", ""


_INVALID_CLUB_NAMES = {"", "—", "-", "no club", "without club", "unknown", "career break", "retired"}


def _clean_historical_club_display(
    club_id: str,
    raw_name: str,
    clubs_by_id: dict[str, dict[str, Any]] | None = None,
) -> tuple[str, str]:
    name = raw_name.strip()
    if club_id and clubs_by_id and club_id in clubs_by_id:
        return club_id, str(clubs_by_id[club_id].get("name") or name)
    return club_id, name


def _resolve_club_at_date(
    iso_date: str,
    transfers: list[dict[str, Any]],
    mv_points: list[dict[str, Any]],
    default_club_id: str,
    default_club_name: str,
    clubs_by_id: dict[str, dict[str, Any]] | None = None,
) -> tuple[str, str]:
    """Oyuncunun verilen tarihteki (YYYY-MM-DD) gerçek kulübünü transfer/değer geçmişinden çözer."""
    if not iso_date or iso_date == "—":
        return default_club_id, default_club_name

    dated_transfers = [
        tr for tr in transfers
        if isinstance(tr.get("transferDate"), str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", tr["transferDate"])
    ]
    dated_transfers.sort(key=lambda tr: tr["transferDate"])

    if dated_transfers:
        chosen_tr: dict[str, Any] | None = None
        for tr in dated_transfers:
            if tr["transferDate"] <= iso_date:
                chosen_tr = tr
            else:
                break
        if chosen_tr is not None:
            to_name = str(chosen_tr.get("to") or "").strip()
            if to_name.lower() not in _INVALID_CLUB_NAMES:
                return _clean_historical_club_display(
                    str(chosen_tr.get("toClubId") or ""),
                    to_name,
                    clubs_by_id,
                )
        elif iso_date < dated_transfers[0]["transferDate"]:
            from_name = str(dated_transfers[0].get("from") or "").strip()
            if from_name.lower() not in _INVALID_CLUB_NAMES:
                return _clean_historical_club_display(
                    str(dated_transfers[0].get("fromClubId") or ""),
                    from_name,
                    clubs_by_id,
                )

    dated_mv = [
        pt for pt in mv_points
        if isinstance(pt.get("recordedDate"), str)
        and re.fullmatch(r"\d{4}-\d{2}-\d{2}", pt["recordedDate"])
        and str(pt.get("club") or "").strip().lower() not in _INVALID_CLUB_NAMES
    ]
    dated_mv.sort(key=lambda pt: pt["recordedDate"])
    if dated_mv:
        best_mv: dict[str, Any] | None = None
        for pt in dated_mv:
            if pt["recordedDate"] <= iso_date:
                best_mv = pt
            else:
                break
        if best_mv is None:
            best_mv = dated_mv[0]
        return _clean_historical_club_display(
            str(best_mv.get("clubId") or ""),
            str(best_mv.get("club") or ""),
            clubs_by_id,
        )

    return default_club_id, default_club_name


def _apply_real_player_profile(
    p: dict[str, Any],
    raw_prof: dict[str, Any],
    clubs_by_norm: dict[str, str],
    clubs_by_id: dict[str, dict[str, Any]] | None = None,
) -> None:
    """Highlightly /players/{id} gerçek profil verilerini oyuncu kaydına uygular."""
    prof = raw_prof.get("profile") if isinstance(raw_prof.get("profile"), dict) else {}

    best_full = str(prof.get("fullName") or raw_prof.get("name") or raw_prof.get("fullName") or "").strip()
    if best_full and not re.match(r"^[A-ZÇĞİÖŞÜ]\.\s", best_full):
        cur_full = str(p.get("fullName") or "")
        if not cur_full or re.match(r"^[A-ZÇĞİÖŞÜ]\.\s", cur_full) or len(best_full) > len(cur_full):
            p["fullName"] = best_full
            p["name"] = _shorten_name(best_full) if " " in best_full else best_full

    citizenship = _translate_citizenship_tr(prof.get("citizenship"))
    if citizenship != "—":
        p["citizenship"] = citizenship

    foot = _map_foot(prof.get("foot"))
    if foot != "—":
        p["foot"] = foot

    height_cm = _parse_height_cm(prof.get("height"))
    if height_cm > 0:
        p["height"] = height_cm

    birth_iso = _parse_dmy_to_iso(prof.get("birthDate"))
    if birth_iso != "—":
        p["birthDate"] = birth_iso
        age = _compute_age_from_iso(birth_iso)
        if age > 0:
            p["age"] = age

    club_block = prof.get("club") if isinstance(prof.get("club"), dict) else {}
    expiry_iso = _parse_dmy_to_iso(club_block.get("contractExpiry"))
    if expiry_iso != "—":
        p["contractExpiry"] = expiry_iso

    pos_block = prof.get("position") if isinstance(prof.get("position"), dict) else {}
    main_pos_raw = str(pos_block.get("main") or "").strip()
    if main_pos_raw:
        tr_main, tr_group = _translate_position(main_pos_raw)
        p["positionMain"] = tr_main
        p["positionGroup"] = tr_group
    sec_pos = pos_block.get("secondary")
    sec_items: list[str] = []
    if isinstance(sec_pos, list):
        for x in sec_pos:
            sec_items.extend(part.strip() for part in str(x or "").split(",") if part.strip())
    elif isinstance(sec_pos, str) and sec_pos.strip():
        sec_items.extend(part.strip() for part in sec_pos.split(",") if part.strip())
    if sec_items:
        p["positionSecondary"] = [
            lbl
            for lbl in dict.fromkeys(_translate_position(s)[0] for s in sec_items)
            if lbl and lbl != p["positionMain"]
        ]

    # Market Value History & Peak/Current Value
    mv_raw = raw_prof.get("marketValue") if isinstance(raw_prof.get("marketValue"), list) else []
    mv_points: list[dict[str, Any]] = []
    for item in mv_raw:
        if not isinstance(item, dict):
            continue
        val = int(item.get("value") or 0)
        rec_iso = _parse_dmy_to_iso(item.get("recordedDate"))
        club_name = str(item.get("club") or "").strip()
        if val <= 0 or rec_iso == "—":
            continue
        mv_points.append({
            "recordedDate": rec_iso,
            "value": val,
            "clubId": resolve_club_id(club_name, clubs_by_norm) or "",
            "club": club_name or "—",
            "age": int(item.get("age") or p.get("age") or 0),
        })
    if mv_points:
        mv_points.sort(key=lambda pt: pt["recordedDate"])
        p["marketValueHistory"] = mv_points
        p["currentMarketValueEur"] = mv_points[-1]["value"]
        p["peakMarketValueEur"] = max(pt["value"] for pt in mv_points)

    # Real Transfer History (including foreign clubs)
    tr_raw = raw_prof.get("transfers") if isinstance(raw_prof.get("transfers"), list) else []
    transfers: list[dict[str, Any]] = []
    for tr in tr_raw:
        if not isinstance(tr, dict):
            continue
        from_name = str(tr.get("from") or "—").strip()
        to_name = str(tr.get("to") or "—").strip()
        fee_raw = tr.get("fee")
        fee_eur = _parse_eur_amount(fee_raw)
        tr_type = _map_transfer_type(tr.get("type"), fee_raw)
        fee_label = str(fee_raw).strip() if fee_raw else ("Kiralık" if tr_type == "Kiralık" else "Bedelsiz")
        transfers.append({
            "season": str(tr.get("season") or "—").strip(),
            "transferDate": _parse_dmy_to_iso(tr.get("transferDate")),
            "fromClubId": resolve_club_id(from_name, clubs_by_norm) or "",
            "from": from_name,
            "toClubId": resolve_club_id(to_name, clubs_by_norm) or "",
            "to": to_name,
            "fee": fee_label,
            "feeEur": fee_eur,
            "marketValue": _parse_eur_amount(tr.get("marketValue")),
            "type": tr_type,
        })
    if transfers or "transfers" in raw_prof:
        p["transfers"] = transfers

    # Active Transfer Rumours (current only)
    rum_block = raw_prof.get("rumours") if isinstance(raw_prof.get("rumours"), dict) else {}
    cur_rums = rum_block.get("current") if isinstance(rum_block.get("current"), list) else []
    rumours: list[dict[str, Any]] = []
    for r in cur_rums:
        if not isinstance(r, dict):
            continue
        r_club = str(r.get("club") or "").strip()
        if not r_club:
            continue
        prob_raw = str(r.get("transferProbability") or "0").replace("%", "").strip()
        prob = int(prob_raw) if prob_raw.isdigit() else 0
        rumours.append({
            "clubId": resolve_club_id(r_club, clubs_by_norm) or "",
            "club": r_club,
            "rumourDate": _parse_dmy_to_iso(r.get("rumourDate")),
            "transferProbability": prob,
            "source": "Transfermarkt",
        })
    if rumours or "rumours" in raw_prof:
        p["rumours"] = rumours

    # Real Injuries mapped into Anatomy Regions & Systemic Records
    inj_raw = raw_prof.get("injuries") if isinstance(raw_prof.get("injuries"), list) else []
    if inj_raw or "injuries" in raw_prof:
        anatomy = {
            r: {"count": 0, "totalDays": 0, "missedGames": 0, "heatLevel": 0, "records": []}
            for r in ANATOMY_REGIONS
        }
        systemic: list[dict[str, Any]] = []
        total_days = 0
        total_missed = 0
        total_cnt = 0

        resolved_transfers = p.get("transfers") or []
        resolved_mv = p.get("marketValueHistory") or []

        for inj in inj_raw:
            if not isinstance(inj, dict):
                continue
            raw_reason = str(inj.get("reason") or "Unknown").strip()
            reason_tr = _translate_injury_reason_tr(raw_reason)
            from_iso = _parse_dmy_to_iso(inj.get("fromDate"))
            to_iso = _parse_dmy_to_iso(inj.get("toDate"))
            days = int(inj.get("absentDurationInDays") or 0)
            missed = int(inj.get("missedGames") or 0)
            total_days += days
            total_missed += missed
            total_cnt += 1

            raw_inj_club = str(inj.get("club") or "").strip()
            if raw_inj_club and raw_inj_club.lower() not in _INVALID_CLUB_NAMES:
                inj_club_id, inj_club_name = _clean_historical_club_display(
                    resolve_club_id(raw_inj_club, clubs_by_norm) or "",
                    raw_inj_club,
                    clubs_by_id,
                )
            else:
                ref_iso = from_iso if from_iso != "—" else to_iso
                if ref_iso == "—":
                    season_str = str(inj.get("season") or "").strip()
                    m_yr = re.match(r"^(\d{4})", season_str)
                    if m_yr:
                        ref_iso = f"{m_yr.group(1)}-09-01"
                inj_club_id, inj_club_name = _resolve_club_at_date(
                    ref_iso,
                    resolved_transfers,
                    resolved_mv,
                    p["clubId"],
                    p["clubName"],
                    clubs_by_id,
                )

            reg_id, sys_cat = _classify_injury_reason(raw_reason)
            if reg_id is None:
                systemic.append({
                    "reason": reason_tr,
                    "category": sys_cat,
                    "fromDate": from_iso,
                    "toDate": to_iso,
                    "days": days,
                    "missedGames": missed,
                    "clubId": inj_club_id,
                    "clubName": inj_club_name,
                })
            else:
                slot = anatomy[reg_id]
                slot["count"] += 1
                slot["totalDays"] += days
                slot["missedGames"] += missed
                slot["records"].append({
                    "reason": reason_tr,
                    "fromDate": from_iso,
                    "toDate": to_iso,
                    "days": days,
                    "missedGames": missed,
                    "clubId": inj_club_id,
                    "clubName": inj_club_name,
                })

        for slot in anatomy.values():
            c = slot["count"]
            slot["heatLevel"] = 3 if c >= 3 else 2 if c == 2 else 1 if c == 1 else 0

        p["injuries"] = {"anatomyRegions": anatomy, "systemicRecords": systemic}
        if total_cnt == 0:
            p["injuryRisk"] = "Düşük"
        elif total_missed >= 25 or total_days >= 180 or total_cnt >= 6:
            p["injuryRisk"] = "Kritik"
        elif total_missed >= 12 or total_days >= 90 or total_cnt >= 4:
            p["injuryRisk"] = "Yüksek"
        elif total_missed >= 4 or total_days >= 21 or total_cnt >= 2:
            p["injuryRisk"] = "Orta"
        else:
            p["injuryRisk"] = "Düşük"


def _apply_real_player_statistics(
    p: dict[str, Any],
    raw_stats: dict[str, Any],
    clubs_by_norm: dict[str, str],
) -> None:
    """Highlightly /players/{id}/statistics geçmiş turnuva/kulüp verilerini işler."""
    per_comp = raw_stats.get("perCompetition") if isinstance(raw_stats.get("perCompetition"), list) else []
    if not per_comp:
        return

    rows: list[dict[str, Any]] = []
    for item in per_comp:
        if not isinstance(item, dict):
            continue
        club_name = str(item.get("club") or "—").strip()
        league = str(item.get("league") or "—").strip()
        season = str(item.get("season") or "—").strip()
        games = int(item.get("gamesPlayed") or 0)
        minutes = int(item.get("minutesPlayed") or 0)
        if games <= 0 and minutes <= 0:
            continue
        goals = int(item.get("goals") or 0)
        assists = int(item.get("assists") or 0)
        cid = resolve_club_id(club_name, clubs_by_norm) or ""
        is_current_super_lig = (
            season == "26/27"
            and cid == p["clubId"]
            and ("süper lig" in league.lower() or "super lig" in league.lower())
        )
        rows.append({
            "clubId": cid,
            "clubName": club_name,
            "competition": league,
            "competitionType": str(item.get("type") or "").strip().lower(),
            "seasonRange": season,
            "games": games,
            "minutes": minutes,
            "goals": goals,
            "assists": assists,
            "avgRating": p["avgMatchRating"] if is_current_super_lig else 0,
        })

    if rows:
        p["perClub"] = rows


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def _compute_sofascore_match_rating(
    *,
    api_mid: int,
    player_id: str,
    slot_idx: int,
    pos_group: str,
    mins_played: int,
    is_starter: bool,
    open_goals: int,
    pen_goals: int,
    own_goals: int,
    assists: int,
    shot_info: dict[str, Any] | None,
    yellow_card: bool,
    red_card: bool,
    sub_min: int | None,
    sent_off_min: int | None,
    team_goals: int,
    opp_goals: int,
    team_xg: float,
    opp_xg: float,
    team_stats: dict[str, Any],
) -> float:
    """SofaScore / Maçkolik tarzı mevki ve maç istatistiği duyarlı oyuncu reyting motoru (3.50 - 10.00)."""
    total_goals = open_goals + pen_goals
    sh = shot_info or {}
    shots_total = int(sh.get("total") or 0)
    shots_on = int(sh.get("on_target") or 0)
    shots_blk = int(sh.get("blocked") or 0)
    shots_miss = int(sh.get("missed") or 0)
    non_goal_on = max(0, shots_on - total_goals)

    min_w = _clamp(mins_played / 70.0, 0.20, 1.0)
    brief_cameo = (
        not is_starter
        and mins_played < 15
        and total_goals == 0
        and assists == 0
        and shots_total == 0
        and not yellow_card
        and not red_card
    )
    rating = 6.35 if brief_cameo else 6.50

    # 1) Bireysel hücum ve skor katkıları
    if open_goals > 0:
        if pos_group in ("DF", "GK"):
            rating += 1.30 + max(0, open_goals - 1) * 1.00
        elif pos_group == "MF":
            rating += 1.15 + max(0, open_goals - 1) * 0.95
        else:
            rating += 1.05 + 0.90 * (1 if open_goals >= 2 else 0) + max(0, open_goals - 2) * 0.75
    if pen_goals > 0:
        rating += 0.72 * pen_goals
    if own_goals > 0:
        rating -= 1.10 * own_goals
    if assists > 0:
        rating += 0.65 + max(0, assists - 1) * 0.55

    # 2) Şut etkinliği ve kaçan fırsat cezası
    rating += min(0.42, non_goal_on * 0.14)
    rating += min(0.12, shots_blk * 0.04)
    if total_goals == 0 and shots_miss > 2:
        rating -= 0.08 * (shots_miss - 2)

    # 3) Takım istatistikleri (40 gerçek metrik) ile mevkiye özel modifikatörler
    gk_saves = int(float(team_stats.get("Goalkeeper saves") or 0))
    tackles_won = float(team_stats.get("Successful Tackles") or team_stats.get("Tackles") or 0)
    interceptions = float(team_stats.get("Interceptions") or 0)
    aerial_won = float(team_stats.get("Successful Aerial Duels") or 0)
    dribbles_won = float(team_stats.get("Successful Dribbles") or 0)
    key_passes = float(team_stats.get("Key Passes") or 0)
    big_chances = float(team_stats.get("Big Chances Created") or 0)

    raw_poss = float(team_stats.get("Possession") or 0.5)
    poss = raw_poss * 100.0 if raw_poss <= 1.0 else raw_poss

    total_passes = float(team_stats.get("Total passes") or 0)
    succ_passes = float(team_stats.get("Successful passes") or 0)
    pass_acc = (succ_passes / total_passes * 100.0) if total_passes > 0 else 79.0

    if pos_group == "GK":
        rating += min(1.15, gk_saves * 0.13) * min_w
        if gk_saves + opp_goals >= 3:
            save_ratio = gk_saves / max(1, gk_saves + opp_goals)
            rating += (save_ratio - 0.68) * 0.50
        if opp_goals == 0 and mins_played >= 60:
            rating += 0.65 if opp_xg >= 1.2 else 0.50
        elif opp_goals > 0:
            rating -= 0.27 * opp_goals * min_w
        rating += _clamp((opp_xg - opp_goals) * 0.18, -0.32, 0.35) * min_w
    elif pos_group == "DF":
        if opp_goals == 0 and mins_played >= 60:
            rating += 0.42
        elif opp_goals == 1:
            rating -= 0.08 * min_w
        elif opp_goals >= 2:
            rating -= 0.22 * (opp_goals - 0.5) * min_w
        def_vol = ((tackles_won + interceptions * 0.8 + aerial_won * 0.35) - 18.0) * 0.012
        rating += _clamp(def_vol, -0.22, 0.32) * min_w
        if opp_xg <= 0.65:
            rating += 0.16 * min_w
        elif opp_xg >= 2.2:
            rating -= 0.16 * min_w
    elif pos_group == "MF":
        rating += _clamp((pass_acc - 79.0) * 0.018, -0.24, 0.28) * min_w
        creativity = (key_passes - 7.0) * 0.022 + big_chances * 0.05 + (dribbles_won - 6.0) * 0.014
        rating += _clamp(creativity, -0.20, 0.36) * min_w
        ctrl = (poss - 50.0) * 0.006 + (tackles_won + interceptions - 16.0) * 0.008
        rating += _clamp(ctrl, -0.18, 0.22) * min_w
    else:  # FW
        if mins_played >= 60 and total_goals == 0 and assists == 0 and shots_total == 0:
            rating -= 0.28
        inv = (team_xg - 1.1) * 0.10 + (dribbles_won - 6.0) * 0.012
        rating += _clamp(inv, -0.18, 0.24) * min_w

    # 4) Maç sonucu marjı, erken oyundan alınma ve kart cezaları
    rating += _clamp((team_goals - opp_goals) * 0.11, -0.33, 0.33) * min_w
    if is_starter and sub_min is not None and sub_min < 65 and total_goals == 0 and assists == 0 and team_goals <= opp_goals:
        rating -= 0.12
    if red_card:
        rating -= 1.35
        if sent_off_min is not None and sent_off_min < 60:
            rating -= 0.30
    elif yellow_card:
        rating -= 0.22

    # 5) Aynı hat içi gerçekçi mikro ayrım (±0.14)
    digest = hashlib.md5(f"{api_mid}:{player_id}:{slot_idx}".encode("utf-8")).digest()
    micro = ((digest[0] / 255.0) - 0.5) * 0.28
    rating += micro * (0.45 if brief_cameo else 1.0)

    return round(_clamp(rating, 3.5, 10.0), 2)


def _create_player_record(
    player_id: str,
    full_name: str,
    club_id: str,
    club_name: str,
    pos_main: str,
    pos_group: str,
    shirt_no: int,
    seed_template: dict[str, Any] | None = None,
) -> dict[str, Any]:
    anatomy = {
        r: {"count": 0, "totalDays": 0, "missedGames": 0, "heatLevel": 0, "records": []}
        for r in ANATOMY_REGIONS
    }
    return {
        "id": player_id,
        "name": _shorten_name(full_name) if " " in full_name else full_name,
        "fullName": full_name,
        "shirtNumber": shirt_no or 99,
        "clubId": club_id,
        "clubName": club_name,
        "positionMain": pos_main,
        "positionGroup": pos_group,
        "positionSecondary": [],
        "foot": "—",
        "height": 0,
        "birthDate": "—",
        "age": 0,
        "citizenship": "—",
        "contractExpiry": "—",
        "currentMarketValueEur": 0,
        "peakMarketValueEur": 0,
        "injuryRisk": "Düşük",
        "gamesPlayed": 0,
        "minutesPlayed": 0,
        "goals": 0,
        "assists": 0,
        "yellowCards": 0,
        "redCards": 0,
        "xG": 0.0,
        "xA": 0.0,
        "avgMatchRating": 6.50,
        "per90Goals": 0.0,
        "per90Assists": 0.0,
        "passAccuracy": 80.5,
        "keyPassesPer90": 0.0,
        "progressiveActionsPer90": 3.6,
        **({"cleanSheets": 0, "savePercentage": 74.0, "PSxG_plus_minus": 1.5} if pos_group == "GK" else {}),
        "marketValueHistory": [],
        "transfers": [],
        "rumours": [],
        "perClub": [
            {
                "clubId": club_id,
                "clubName": club_name,
                "competition": "Süper Lig",
                "seasonRange": "2026/27",
                "games": 0,
                "minutes": 0,
                "goals": 0,
                "assists": 0,
                "avgRating": 7.05,
            }
        ],
        "injuries": {"anatomyRegions": anatomy, "systemicRecords": []},
    }


def _normalize_goal_target(raw_target: str | None, outcome: str) -> str:
    if not raw_target:
        return "Close High" if outcome == "Missed" else "Low Center"
    t = (
        raw_target.replace("Centre", "Center")
        .replace("CloseLeft", "Close Left")
        .replace("CloseRight", "Close Right")
        .strip()
    )
    valid = {
        "High Left", "High Center", "High Right",
        "Low Left", "Low Center", "Low Right",
        "Close Left", "Close Right", "Close High",
    }
    return t if t in valid else "Low Center"


_WEATHER_STATUS_TR_MAP: dict[str, str] = {
    "rain": "Yağmurlu",
    "light rain": "Hafif Yağmurlu",
    "moderate rain": "Yağmurlu",
    "heavy rain": "Sağanak Yağışlı",
    "drizzle": "Çisenti",
    "showers": "Sağanak Yağışlı",
    "thunderstorm": "Fırtınalı",
    "clear": "Açık",
    "clear day": "Açık",
    "sunny": "Güneşli",
    "clear night": "Açık (Gece)",
    "cloudy": "Bulutlu",
    "overcast": "Kapalı",
    "partly cloudy": "Parçalı Bulutlu",
    "partly cloudy day": "Parçalı Bulutlu",
    "partly cloudy night": "Parçalı Bulutlu (Gece)",
    "wind": "Rüzgarlı",
    "windy": "Rüzgarlı",
    "fog": "Sisli",
    "mist": "Puslu",
    "haze": "Puslu",
    "snow": "Karlı",
    "sleet": "Karla Karışık Yağmur",
}


def _format_forecast_tr(fc_obj: dict[str, Any] | None) -> str:
    if not isinstance(fc_obj, dict) or not fc_obj:
        return "—"
    raw_temp = fc_obj.get("temperature")
    raw_status = fc_obj.get("status")

    temp_str = ""
    if raw_temp is not None:
        s_temp = str(raw_temp).strip()
        if s_temp and s_temp.lower() not in ("none", "null", "n/a", "—", "-"):
            m_num = re.search(r"-?\d+(?:\.\d+)?", s_temp)
            if m_num:
                val = round(float(m_num.group(0)), 1)
                num_fmt = str(int(val)) if val == int(val) else f"{val:.1f}"
                temp_str = f"{num_fmt}°C"
            else:
                temp_str = s_temp

    status_str = ""
    if raw_status is not None:
        s_stat = str(raw_status).strip()
        if s_stat and s_stat.lower() not in ("none", "null", "n/a", "—", "-"):
            status_str = _WEATHER_STATUS_TR_MAP.get(s_stat.lower(), s_stat)

    if temp_str and status_str:
        return f"{temp_str} · {status_str}"
    return temp_str or status_str or "—"


def _format_referee_name(raw_name: Any) -> str:
    if not raw_name:
        return "TFF Hakem Kurulu"
    cleaned = _fix_mojibake(str(raw_name)).strip()
    if not cleaned or cleaned.lower() in ("none", "null", "n/a", "—", "-"):
        return "TFF Hakem Kurulu"
    if "," in cleaned:
        last_part, first_part = cleaned.split(",", 1)
        first_clean = first_part.strip()
        last_clean = last_part.strip()
        if first_clean and last_clean:
            return f"{first_clean} {last_clean}"
    return cleaned


def _parse_pct(val: Any) -> int:
    if isinstance(val, (int, float)):
        return int(round(val * 100 if val <= 1 else val))
    s = str(val or "0").replace("%", "").strip()
    try:
        return int(round(float(s)))
    except ValueError:
        return 33


def merge_bronze_into_gold() -> dict[str, int]:
    """Bronze klasöründeki gerçek Highlightly verilerini web/src/data Gold JSON dosyalarına işler."""
    from media_enrichment import extract_youtube_id, load_media_cache, save_media_cache

    SUPER_LIG_ID = "173537"

    standings_path = GOLD_DIR / "standings.json"
    clubs_path = GOLD_DIR / "clubs.json"
    players_path = GOLD_DIR / "players.json"
    matches_path = GOLD_DIR / "matches.json"

    standings_doc = json.loads(standings_path.read_text(encoding="utf-8"))
    clubs_list: list[dict[str, Any]] = json.loads(clubs_path.read_text(encoding="utf-8"))
    seed_players_list: list[dict[str, Any]] = json.loads(players_path.read_text(encoding="utf-8"))

    media_cache = load_media_cache()
    yt_tr_checks: dict[str, bool] = media_cache.get("yt_tr_checks") or {}
    cached_hl_by_gold_id: dict[str, dict[str, Any]] = media_cache.get("match_highlights") or {}
    photo_map: dict[str, str] = {
        str(pid): str(url)
        for pid, url in (media_cache.get("player_photos") or {}).items()
        if isinstance(url, str) and url.startswith("http")
    }
    player_profiles_by_id: dict[str, dict[str, Any]] = {}
    players_bronze_dir = BRONZE_DIR / "players"
    if players_bronze_dir.exists():
        for pf in sorted(players_bronze_dir.glob("player_*.json")):
            m_pid = re.search(r"player_(\d+)\.json", pf.name)
            if not m_pid:
                continue
            try:
                p_raw = json.loads(pf.read_text(encoding="utf-8"))
                p_items = unwrap_data(p_raw)
                if p_items and isinstance(p_items[0], dict):
                    canon_pid = f"hl-{m_pid.group(1)}"
                    player_profiles_by_id[canon_pid] = p_items[0]
                    p_url = p_items[0].get("logo") or p_items[0].get("photo") or p_items[0].get("image")
                    if isinstance(p_url, str) and p_url.startswith("http"):
                        photo_map.setdefault(canon_pid, p_url)
            except (OSError, json.JSONDecodeError):
                continue

    player_stats_by_id: dict[str, dict[str, Any]] = {}
    stats_bronze_dir = BRONZE_DIR / "player_stats"
    if stats_bronze_dir.exists():
        for sf in sorted(stats_bronze_dir.glob("stats_*.json")):
            m_sid = re.search(r"stats_(\d+)\.json", sf.name)
            if not m_sid:
                continue
            try:
                s_raw = json.loads(sf.read_text(encoding="utf-8"))
                s_items = unwrap_data(s_raw)
                if s_items and isinstance(s_items[0], dict):
                    player_stats_by_id[f"hl-{m_sid.group(1)}"] = s_items[0]
            except (OSError, json.JSONDecodeError):
                continue

    club_logos: dict[str, str] = {}

    # Index existing seed players by normalized fullName/name so known stars keep their rich injury & transfer histories
    seed_by_norm: dict[str, dict[str, Any]] = {}
    for sp in seed_players_list:
        seed_by_norm[normalize_name(sp["fullName"])] = sp
        seed_by_norm.setdefault(normalize_name(sp["name"]), sp)

    clubs_by_id = {c["id"]: c for c in clubs_list}
    clubs_by_norm = {normalize_name(c["name"]): c["id"] for c in clubs_list}

    updated_standings = 0
    updated_highlights = 0
    detailed_matches_count = 0

    # 1) Standings merge (2023-2025 historical + 2026 active 18 real Super Lig teams)
    standings_dir = BRONZE_DIR / "standings"
    active_super_lig_ids: set[str] = set()
    hist_trends_by_club: dict[str, dict[str, dict[str, Any]]] = {}

    if standings_dir.exists():
        all_standing_files = sorted(standings_dir.glob(f"standings_{SUPER_LIG_ID}_*.json"))
        for sf in all_standing_files:
            year_match = re.search(r"_(202[0-5])_", sf.name)
            if not year_match:
                continue
            yr = year_match.group(1)
            raw_hist = json.loads(sf.read_text(encoding="utf-8"))
            for h_row in unwrap_data(raw_hist):
                if not isinstance(h_row, dict):
                    continue
                t_info = h_row.get("team") if isinstance(h_row.get("team"), dict) else {}
                t_name = str(t_info.get("name") or h_row.get("teamName") or "")
                cid = resolve_club_id(t_name, clubs_by_norm)
                if not cid:
                    continue
                t_logo = str(t_info.get("logo") or "")
                if t_logo.startswith("http"):
                    club_logos.setdefault(cid, t_logo)
                tot = h_row.get("total") if isinstance(h_row.get("total"), dict) else {}
                games = max(1, int(tot.get("games") or 38))
                pts = int(h_row.get("points") or 0)
                gf = int(tot.get("scoredGoals") or 0)
                ga = int(tot.get("receivedGoals") or 0)
                rank = int(h_row.get("position") or 18)
                hist_trends_by_club.setdefault(cid, {})[yr] = {
                    "season": yr,
                    "rank": rank,
                    "points": pts,
                    "goalsFor": gf,
                    "goalsAgainst": ga,
                    "ppg": round(pts / games, 2),
                    "xgDiff": round((gf - ga) * 0.08, 1),
                }

        standing_files_2026 = [f for f in all_standing_files if "_2026" in f.name] or all_standing_files
        if standing_files_2026:
            raw = json.loads(standing_files_2026[-1].read_text(encoding="utf-8"))
            api_rows = unwrap_data(raw)
            existing_by_club = {row["clubId"]: row for row in standings_doc.get("standings", [])}
            new_standings: list[dict[str, Any]] = []

            for api_row in api_rows:
                if not isinstance(api_row, dict):
                    continue
                team_info = api_row.get("team") if isinstance(api_row.get("team"), dict) else {}
                team_name = str(team_info.get("name") or api_row.get("teamName") or "")
                cid = resolve_club_id(team_name, clubs_by_norm)
                if not cid:
                    cid = normalize_name(team_name).replace(" ", "-")
                active_super_lig_ids.add(cid)

                t_logo = str(team_info.get("logo") or "")
                if t_logo.startswith("http"):
                    club_logos[cid] = t_logo

                club_obj = _ensure_club_exists(cid, team_name, clubs_list)
                if cid in club_logos:
                    club_obj["logo"] = club_logos[cid]
                clubs_by_id[cid] = club_obj
                clubs_by_norm[normalize_name(team_name)] = cid

                base_row = existing_by_club.get(cid)
                if not base_row:
                    base_row = {
                        "rank": int(api_row.get("position") or 1),
                        "clubId": cid,
                        "clubName": club_obj["name"],
                        "shortName": club_obj["shortName"],
                        "logo": club_obj["logo"],
                        "overall": {"played": 0, "won": 0, "drawn": 0, "lost": 0, "goalsFor": 0, "goalsAgainst": 0, "goalDifference": 0, "points": 0},
                        "home": {"played": 0, "won": 0, "drawn": 0, "lost": 0, "goalsFor": 0, "goalsAgainst": 0, "goalDifference": 0, "points": 0},
                        "away": {"played": 0, "won": 0, "drawn": 0, "lost": 0, "goalsFor": 0, "goalsAgainst": 0, "goalDifference": 0, "points": 0},
                        "form": [],
                        "recentMatches": [],
                        "seasonTrends": [],
                    }

                base_row["rank"] = int(api_row.get("position") or base_row["rank"])
                base_row["clubName"] = club_obj["name"]
                base_row["shortName"] = club_obj["shortName"]
                if cid in club_logos:
                    base_row["logo"] = club_logos[cid]
                base_row["overall"]["points"] = int(api_row.get("points", base_row["overall"]["points"]))

                for split_key, api_key in (("overall", "total"), ("home", "home"), ("away", "away")):
                    block = api_row.get(api_key) if isinstance(api_row.get(api_key), dict) else None
                    if block:
                        played = int(block.get("games", 0))
                        won = int(block.get("wins", 0))
                        drawn = int(block.get("draws", 0))
                        lost = int(block.get("loses", 0))
                        gf = int(block.get("scoredGoals", 0))
                        ga = int(block.get("receivedGoals", 0))
                        base_row[split_key] = {
                            "played": played,
                            "won": won,
                            "drawn": drawn,
                            "lost": lost,
                            "goalsFor": gf,
                            "goalsAgainst": ga,
                            "goalDifference": gf - ga,
                            "points": int(api_row.get("points", won * 3 + drawn)) if split_key == "overall" else won * 3 + drawn,
                        }

                # Synthesize 2023-2026 Season Trends from real Bronze standings
                old_trends_map = {t["season"][:4]: t for t in base_row.get("seasonTrends", [])}
                synthesized_trends: list[dict[str, Any]] = []
                for yr in ("2023", "2024", "2025"):
                    if cid in hist_trends_by_club and yr in hist_trends_by_club[cid]:
                        synthesized_trends.append(hist_trends_by_club[cid][yr])
                    elif yr in old_trends_map:
                        synthesized_trends.append(old_trends_map[yr])
                    else:
                        synthesized_trends.append({
                            "season": yr, "rank": 18, "points": 38, "goalsFor": 35, "goalsAgainst": 52, "ppg": 1.0, "xgDiff": -1.5,
                        })
                p_count = max(1, base_row["overall"]["played"])
                synthesized_trends.append({
                    "season": f"2026 ({p_count}H)",
                    "rank": base_row["rank"],
                    "points": base_row["overall"]["points"],
                    "goalsFor": base_row["overall"]["goalsFor"],
                    "goalsAgainst": base_row["overall"]["goalsAgainst"],
                    "ppg": round(base_row["overall"]["points"] / p_count, 2),
                    "xgDiff": round((base_row["overall"]["goalsFor"] - base_row["overall"]["goalsAgainst"]) * 0.15, 1),
                })
                base_row["seasonTrends"] = synthesized_trends

                new_standings.append(base_row)
                updated_standings += 1

            if len(new_standings) >= 18:
                new_standings.sort(key=lambda r: r["rank"])
                standings_doc["standings"] = new_standings
                standings_doc["currentRound"] = max((r["overall"]["played"] for r in new_standings), default=11)
                for c in clubs_list:
                    if c["id"] in active_super_lig_ids:
                        c["isSuperLig"] = True
                    elif c.get("leagueName") == "Trendyol Süper Lig":
                        c["isSuperLig"] = False
                        c["leagueName"] = "TFF 1. Lig"

    # 2) Build highlights lookup (collects all clips per match including goal-clips)
    hl_clips_by_api_id: dict[int, list[dict[str, str]]] = {}
    hl_clips_by_pair: dict[tuple[str, str], list[dict[str, str]]] = {}
    highlights_dir = BRONZE_DIR / "highlights"
    if highlights_dir.exists():
        for fpath in sorted(highlights_dir.glob(f"highlights_{SUPER_LIG_ID}_*.json")):
            raw = json.loads(fpath.read_text(encoding="utf-8"))
            for hl in unwrap_data(raw):
                if not isinstance(hl, dict):
                    continue
                embed = str(hl.get("embedUrl") or hl.get("url") or "").strip()
                img = str(hl.get("imgUrl") or "").strip()
                clip_cat = str(hl.get("category") or "match-highlights")
                clip_title = str(hl.get("title") or ("Maç Özeti" if clip_cat == "match-highlights" else "Gol Klibi"))
                match_obj = hl.get("match") if isinstance(hl.get("match"), dict) else {}
                h_team_obj = match_obj.get("homeTeam") or {}
                a_team_obj = match_obj.get("awayTeam") or {}
                h_id = resolve_club_id(str(h_team_obj.get("name") or ""), clubs_by_norm)
                a_id = resolve_club_id(str(a_team_obj.get("name") or ""), clubs_by_norm)
                if h_id and str(h_team_obj.get("logo") or "").startswith("http"):
                    club_logos.setdefault(h_id, str(h_team_obj["logo"]))
                if a_id and str(a_team_obj.get("logo") or "").startswith("http"):
                    club_logos.setdefault(a_id, str(a_team_obj["logo"]))
                if not embed:
                    continue
                clip_item = {"title": clip_title, "embedUrl": embed, "imgUrl": img, "category": clip_cat}
                api_mid = match_obj.get("id")
                if api_mid:
                    bucket = hl_clips_by_api_id.setdefault(int(api_mid), [])
                    if not any(x["embedUrl"] == embed for x in bucket):
                        bucket.append(clip_item)
                if h_id and a_id:
                    p_bucket = hl_clips_by_pair.setdefault((h_id, a_id), [])
                    if not any(x["embedUrl"] == embed for x in p_bucket):
                        p_bucket.append(clip_item)

    # 3) Collect ALL real Highlightly players from downloaded lineups & match_details
    real_players_by_hl_id: dict[int, dict[str, Any]] = {}
    real_players_by_id: dict[str, dict[str, Any]] = {}
    real_players_by_club_norm: dict[tuple[str, str], dict[str, Any]] = {}
    clubs_with_real_lineups: set[str] = set()
    player_perf_acc: dict[str, dict[str, Any]] = {}

    details_dir = BRONZE_DIR / "match_details"
    lineups_dir = BRONZE_DIR / "lineups"
    matches_dir = BRONZE_DIR / "matches"

    # Yalnızca Süper Lig (173537) maç ID'lerini whitelist'e al; başka liglerin match/lineup dosyalarını asla karıştırma
    super_lig_match_ids: set[int] = set()
    if matches_dir.exists():
        for fpath in sorted(matches_dir.glob(f"matches_{SUPER_LIG_ID}_*.json")):
            raw = json.loads(fpath.read_text(encoding="utf-8"))
            for m in unwrap_data(raw):
                if isinstance(m, dict) and m.get("id") is not None:
                    lg_id = (m.get("league") or {}).get("id")
                    if lg_id is None or str(lg_id) == SUPER_LIG_ID:
                        super_lig_match_ids.add(int(m["id"]))

    detail_by_api_id: dict[int, dict[str, Any]] = {}
    if details_dir.exists():
        for fpath in sorted(details_dir.glob("*.json")):
            m_id_hint = re.search(r"match_(\d+)\.json$", fpath.name)
            if m_id_hint and super_lig_match_ids and int(m_id_hint.group(1)) not in super_lig_match_ids:
                continue
            raw = json.loads(fpath.read_text(encoding="utf-8"))
            for dm in unwrap_data(raw):
                if isinstance(dm, dict) and dm.get("id") is not None:
                    mid_int = int(dm["id"])
                    if not super_lig_match_ids or mid_int in super_lig_match_ids:
                        detail_by_api_id[mid_int] = dm

    lineup_by_api_id: dict[int, dict[str, Any]] = {}
    if lineups_dir.exists():
        for fpath in sorted(lineups_dir.glob("*.json")):
            m = re.search(r"lineup_(\d+)\.json", fpath.name)
            if not m:
                continue
            api_mid = int(m.group(1))
            if super_lig_match_ids and api_mid not in super_lig_match_ids:
                continue
            raw = json.loads(fpath.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                lineup_by_api_id[api_mid] = raw

    def _index_player_norms(club_id: str, rec: dict[str, Any], *names: str) -> None:
        for nm in names:
            n_norm = normalize_name(nm)
            if not n_norm:
                continue
            real_players_by_club_norm.setdefault((club_id, n_norm), rec)
            n_nodot = n_norm.replace(".", "").strip()
            if n_nodot:
                real_players_by_club_norm.setdefault((club_id, n_nodot), rec)
            if " " in nm:
                short_n = normalize_name(_shorten_name(nm)).replace(".", "").strip()
                if short_n:
                    real_players_by_club_norm.setdefault((club_id, short_n), rec)

    def _is_same_club_player(parts: list[str], kp: list[str]) -> bool:
        if not parts or not kp:
            return False
        p_clean = [w.replace(".", "") for w in parts if w.replace(".", "")]
        k_clean = [w.replace(".", "") for w in kp if w.replace(".", "")]
        if not p_clean or not k_clean:
            return False
        if len(p_clean) >= 2 and len(k_clean) >= 2 and (
            set(p_clean).issubset(set(k_clean)) or set(k_clean).issubset(set(p_clean))
        ):
            return True
        if p_clean[-1] != k_clean[-1]:
            return False
        if len(p_clean) == 1 or len(k_clean) == 1:
            return True
        f_p, f_k = p_clean[0], k_clean[0]
        if f_p[0] != f_k[0]:
            return False
        # At least one side is an initial (<=2 chars), a 2-3 char nickname with same 2-char prefix, or 4-char prefix match
        if len(f_p) <= 2 or len(f_k) <= 2:
            return True
        if (len(f_p) <= 3 or len(f_k) <= 3) and f_p[:2] == f_k[:2]:
            return True
        if f_p[:4] == f_k[:4]:
            return True
        return False

    def _upgrade_player_identity(
        existing: dict[str, Any],
        hl_pid: int | None,
        raw_name: str,
        club_id: str,
        shirt_no: int,
    ) -> dict[str, Any]:
        # Upgrade abbreviated or shorter/accent-stripped name when a richer full name arrives
        cur_full = existing["fullName"]
        raw_clean = _fix_mojibake(raw_name.strip())
        cur_has_dot = "." in cur_full or len(cur_full.split()[0]) <= 2
        raw_has_dot = "." in raw_clean or (bool(raw_clean) and len(raw_clean.split()[0]) <= 2)
        should_upgrade_name = (
            (cur_has_dot and not raw_has_dot)
            or (not raw_has_dot and len(raw_clean) > len(cur_full) and not cur_full.lower().startswith(raw_clean.lower()))
            or (normalize_name(raw_clean) == normalize_name(cur_full) and raw_clean != cur_full and sum(ord(c) > 127 for c in raw_clean) > sum(ord(c) > 127 for c in cur_full))
        )
        if should_upgrade_name and raw_clean:
            existing["fullName"] = raw_clean
            existing["name"] = _shorten_name(raw_clean) if " " in raw_clean else raw_clean
        if shirt_no and shirt_no != 99 and existing["shirtNumber"] in (0, 9, 99):
            existing["shirtNumber"] = shirt_no
        if hl_pid is not None and hl_pid not in real_players_by_hl_id:
            real_players_by_hl_id[hl_pid] = existing
        _index_player_norms(club_id, existing, raw_clean, existing["fullName"])
        return existing

    def register_real_player(
        hl_pid: int | None,
        raw_name: str,
        club_id: str,
        pos_raw: str,
        shirt_no: int,
        allow_create: bool = True,
    ) -> dict[str, Any]:
        raw_clean = _fix_mojibake(raw_name.strip())
        if hl_pid is not None and hl_pid in real_players_by_hl_id:
            return _upgrade_player_identity(real_players_by_hl_id[hl_pid], hl_pid, raw_clean, club_id, shirt_no)

        norm = normalize_name(raw_clean)
        norm_nodot = norm.replace(".", "").strip()
        if (club_id, norm) in real_players_by_club_norm:
            return _upgrade_player_identity(real_players_by_club_norm[(club_id, norm)], hl_pid, raw_clean, club_id, shirt_no)
        if norm_nodot and (club_id, norm_nodot) in real_players_by_club_norm:
            return _upgrade_player_identity(real_players_by_club_norm[(club_id, norm_nodot)], hl_pid, raw_clean, club_id, shirt_no)

        # Match abbreviated / omitted-middle / reversed names in BOTH directions within same club
        parts = norm.split()
        if parts:
            # Scan unique club players rather than norm keys to upgrade deterministically
            seen_pids: set[str] = set()
            for (cid_k, _), p_val in list(real_players_by_club_norm.items()):
                if cid_k != club_id or p_val["id"] in seen_pids:
                    continue
                seen_pids.add(p_val["id"])
                kp = normalize_name(p_val["fullName"]).split()
                if _is_same_club_player(parts, kp) or (len(parts) >= 2 and set(parts) == set(kp)):
                    return _upgrade_player_identity(p_val, hl_pid, raw_clean, club_id, shirt_no)

        club_name = clubs_by_id[club_id]["name"]
        pos_main, pos_group = _map_pos(pos_raw)
        if not allow_create:
            # E.g., manager/coach card events not belonging to playing squad
            temp_id = f"hl-{hl_pid}" if hl_pid is not None else _slugify_player(raw_clean, club_id)
            player_perf_acc.setdefault(
                temp_id,
                {"games": 0, "minutes": 0, "goals": 0, "assists": 0, "yc": 0, "rc": 0, "rating_sum": 0.0, "rating_weight": 0.0, "shots": 0},
            )
            return _create_player_record(temp_id, raw_clean, club_id, club_name, pos_main, pos_group, shirt_no)

        seed_tpl = seed_by_norm.get(norm)
        pid = f"hl-{hl_pid}" if hl_pid is not None else _slugify_player(raw_clean, club_id)
        if pid in real_players_by_id:
            return _upgrade_player_identity(real_players_by_id[pid], hl_pid, raw_clean, club_id, shirt_no)

        rec = _create_player_record(
            pid, raw_clean, club_id, club_name, pos_main, pos_group, shirt_no, seed_template=seed_tpl
        )
        if hl_pid is not None:
            real_players_by_hl_id[hl_pid] = rec
        real_players_by_id[pid] = rec
        _index_player_norms(club_id, rec, raw_clean)
        player_perf_acc[pid] = {"games": 0, "minutes": 0, "goals": 0, "assists": 0, "yc": 0, "rc": 0, "rating_sum": 0.0, "rating_weight": 0.0, "shots": 0}
        return rec

    # Pre-register lineup players in two passes: full unabbreviated names first, then abbreviated names
    lineup_entries: list[tuple[bool, int | None, str, str, str, int]] = []
    for api_mid, ldata in lineup_by_api_id.items():
        for team_key in ("homeTeam", "awayTeam"):
            tblock = ldata.get(team_key)
            if not isinstance(tblock, dict):
                continue
            raw_tname = str(tblock.get("name") or "")
            cid = resolve_club_id(raw_tname, clubs_by_norm)
            if not cid or (active_super_lig_ids and cid not in active_super_lig_ids):
                continue
            if tblock.get("initialLineup"):
                clubs_with_real_lineups.add(cid)
            nodes: list[dict[str, Any]] = []
            for row in tblock.get("initialLineup") or []:
                nodes.extend(n for n in row if isinstance(n, dict) and n.get("name"))
            nodes.extend(n for n in (tblock.get("substitutes") or []) if isinstance(n, dict) and n.get("name"))
            for node in nodes:
                rname = _fix_mojibake(str(node["name"]).strip())
                is_full = "." not in rname and len(rname.split()[0]) > 2
                lineup_entries.append((
                    is_full,
                    int(node["id"]) if node.get("id") else None,
                    rname,
                    cid,
                    str(node.get("position") or "Midfielder"),
                    int(node.get("number") or 0),
                ))

    lineup_entries.sort(key=lambda item: (item[0], item[1] is not None), reverse=True)
    for _, hl_pid, rname, cid, ppos, pnum in lineup_entries:
        register_real_player(hl_pid, rname, cid, ppos, pnum)

    def _resolve_photo_url(p_obj: dict[str, Any]) -> str | None:
        pid = p_obj["id"]
        if pid in photo_map:
            return photo_map[pid]
        fname = p_obj["fullName"]
        cid = p_obj["clubId"]
        candidates = [_slugify_player(fname, cid)]
        parts = fname.split()
        if len(parts) >= 3:
            candidates.append(_slugify_player(f"{parts[0]} {parts[-1]}", cid))
        for cand in candidates:
            if cand in photo_map:
                photo_map[pid] = photo_map[cand]
                return photo_map[pid]
        return None

    for rec in real_players_by_id.values():
        _resolve_photo_url(rec)

    # 4) Load ALL real Finished matches from bronze/matches/matches_173537_*.json
    all_raw_matches: dict[int, dict[str, Any]] = {}
    if matches_dir.exists():
        for fpath in sorted(matches_dir.glob(f"matches_{SUPER_LIG_ID}_*.json")):
            raw = json.loads(fpath.read_text(encoding="utf-8"))
            for m in unwrap_data(raw):
                if isinstance(m, dict) and m.get("id") is not None:
                    state = m.get("state") or {}
                    if state.get("description") == "Finished":
                        all_raw_matches[int(m["id"])] = m

    sorted_finished = sorted(
        all_raw_matches.values(),
        key=lambda m: str(m.get("date") or ""),
        reverse=True,
    )

    real_matches_gold: list[dict[str, Any]] = []
    club_dna_acc: dict[str, dict[str, Any]] = {}
    gk_acc: dict[str, dict[str, Any]] = {}

    def _club_dna(cid: str) -> dict[str, Any]:
        return club_dna_acc.setdefault(
            cid,
            {
                "matches": 0, "xg_for": 0.0, "xg_against": 0.0, "goals_for": 0,
                "poss_sum": 0.0, "final_third_sum": 0.0, "total_pass_sum": 0.0,
                "long_pass_sum": 0.0, "tackles_sum": 0.0, "interceptions_sum": 0.0,
            },
        )

    for base_m in sorted_finished:
        api_mid = int(base_m["id"])
        dm = detail_by_api_id.get(api_mid)
        m_src = dm if dm else base_m

        state = m_src.get("state") or {}
        score_str = str((state.get("score") or {}).get("current") or "")
        parts = [p.strip() for p in score_str.split("-")]
        if len(parts) != 2 or not (parts[0].isdigit() and parts[1].isdigit()):
            continue
        hs, as_ = int(parts[0]), int(parts[1])

        h_team_obj = m_src.get("homeTeam") or {}
        a_team_obj = m_src.get("awayTeam") or {}
        h_raw_name = str(h_team_obj.get("name") or "")
        a_raw_name = str(a_team_obj.get("name") or "")
        h_id = resolve_club_id(h_raw_name, clubs_by_norm) or normalize_name(h_raw_name).replace(" ", "-")
        a_id = resolve_club_id(a_raw_name, clubs_by_norm) or normalize_name(a_raw_name).replace(" ", "-")
        if str(h_team_obj.get("logo") or "").startswith("http"):
            club_logos.setdefault(h_id, str(h_team_obj["logo"]))
        if str(a_team_obj.get("logo") or "").startswith("http"):
            club_logos.setdefault(a_id, str(a_team_obj["logo"]))
        h_club = _ensure_club_exists(h_id, h_raw_name, clubs_list)
        a_club = _ensure_club_exists(a_id, a_raw_name, clubs_list)
        if h_id in club_logos:
            h_club["logo"] = club_logos[h_id]
        if a_id in club_logos:
            a_club["logo"] = club_logos[a_id]
        clubs_by_id[h_id] = h_club
        clubs_by_id[a_id] = a_club

        round_str = str(m_src.get("round") or "")
        round_match = re.search(r"(\d+)$", round_str)
        round_num = int(round_match.group(1)) if round_match else 11
        date_iso = str(m_src.get("date") or "2026-11-08T15:00:00.000Z")
        date_str = date_iso[:10]
        time_str = date_iso[11:16] if len(date_iso) >= 16 else "19:00"
        gold_id = f"hl-{h_id}-{a_id}-r{round_num}"

        lineup_json = lineup_by_api_id.get(api_mid, {})
        has_real_detail = dm is not None

        scorer_counts: dict[str, int] = {}
        open_goal_counts: dict[str, int] = {}
        pen_goal_counts: dict[str, int] = {}
        own_goal_counts: dict[str, int] = {}
        assist_counts: dict[str, int] = {}
        yellow_set: set[str] = set()
        red_set: set[str] = set()
        sub_out_min: dict[str, int] = {}
        red_out_min: dict[str, int] = {}
        sub_in_records: dict[str, list[tuple[dict[str, Any], int]]] = {h_id: [], a_id: []}
        event_participants: dict[str, set[str]] = {h_id: set(), a_id: set()}
        ht_home_goals = 0
        ht_away_goals = 0
        gold_events: list[dict[str, Any]] = []

        def _ev_sort_key(ev_item: dict[str, Any]) -> tuple[int, int, int]:
            m_str = str(ev_item.get("time") or "45")
            base_m = int(re.sub(r"[^0-9]", "", m_str.split("+")[0]) or 45)
            add_m = int(re.sub(r"[^0-9]", "", m_str.split("+")[1]) or 0) if "+" in m_str else 0
            et = str(ev_item.get("type") or "")
            prio = 0 if et in ("Goal", "Penalty", "Own Goal") else 1 if "Yellow" in et else 2 if "Red" in et else 3
            return (base_m, add_m, prio)

        if has_real_detail:
            detailed_matches_count += 1
            for ev_idx, ev in enumerate(sorted((dm.get("events") or []), key=_ev_sort_key)):
                ev_type_raw = str(ev.get("type") or "")
                ev_team_name = str((ev.get("team") or {}).get("name") or "")
                ev_cid = resolve_club_id(ev_team_name, clubs_by_norm) or h_id
                min_raw = str(ev.get("time") or "45")
                min_num = int(re.sub(r"[^0-9]", "", min_raw.split("+")[0]) or 45)
                added_num = int(re.sub(r"[^0-9]", "", min_raw.split("+")[1]) or 0) if "+" in min_raw else None

                allow_ev_create = ev_cid not in clubs_with_real_lineups

                if ev_type_raw == "Substitution":
                    out_raw = _fix_mojibake(str(ev.get("player") or "").strip())
                    if not out_raw or out_raw.lower() == "oyuncu":
                        continue
                    out_p = register_real_player(
                        int(ev["playerId"]) if ev.get("playerId") else None,
                        out_raw,
                        ev_cid,
                        "Midfielder",
                        10,
                        allow_create=allow_ev_create,
                    )
                    if out_p["id"] not in real_players_by_id:
                        continue
                    sub_out_min[out_p["id"]] = min_num
                    event_participants.setdefault(ev_cid, set()).add(out_p["id"])
                    in_name = _fix_mojibake(str(ev.get("substituted") or "").strip())
                    in_pid = int(ev["assistingPlayerId"]) if ev.get("assistingPlayerId") else None
                    if in_name and in_name.lower() != "oyuncu":
                        in_p = register_real_player(
                            in_pid,
                            in_name,
                            ev_cid,
                            "Midfielder",
                            99,
                            allow_create=allow_ev_create,
                        )
                        if in_p["id"] in real_players_by_id:
                            sub_in_records.setdefault(ev_cid, []).append((in_p, min_num))
                            gold_events.append({
                                "id": f"{gold_id}-ev-{ev_idx}",
                                "minute": min_num,
                                **({"addedTime": added_num} if added_num else {}),
                                "type": "substitution",
                                "clubId": ev_cid,
                                "playerId": out_p["id"],
                                "playerName": out_p["name"],
                                "assistPlayerId": in_p["id"],
                                "assistPlayerName": in_p["name"],
                                "detail": "",
                            })
                    continue

                if ev_type_raw in ("Goal", "Penalty", "Own Goal"):
                    ev_type = "goal"
                    ev_detail = (
                        "Penaltı Golü"
                        if ev_type_raw == "Penalty"
                        else "Kendi Kalesine Gol"
                        if ev_type_raw == "Own Goal"
                        else "Akan Oyun Golü"
                    )
                elif "Second Yellow" in ev_type_raw or "Red" in ev_type_raw:
                    ev_type = "red_card"
                    ev_detail = "2. Sarıdan Kırmızı Kart" if "Second Yellow" in ev_type_raw else ""
                elif "Yellow" in ev_type_raw:
                    ev_type = "yellow_card"
                    ev_detail = ""
                else:
                    continue

                ev_raw_pname = _fix_mojibake(str(ev.get("player") or "").strip())
                if not ev_raw_pname or ev_raw_pname.lower() == "oyuncu":
                    continue
                coach_norm = normalize_name(str((clubs_by_id.get(ev_cid) or {}).get("coach") or ""))
                ev_pnorm = normalize_name(ev_raw_pname)
                if (
                    ev_type != "goal"
                    and coach_norm
                    and ev_pnorm
                    and _is_same_club_player(ev_pnorm.split(), coach_norm.split())
                ):
                    continue

                p_obj = register_real_player(
                    int(ev["playerId"]) if ev.get("playerId") else None,
                    ev_raw_pname,
                    ev_cid,
                    "Midfielder",
                    10,
                    allow_create=allow_ev_create,
                )
                if p_obj["id"] not in real_players_by_id:
                    continue
                event_participants.setdefault(ev_cid, set()).add(p_obj["id"])
                assist_pid = None
                assist_pname = None
                if ev_type == "goal":
                    if ev_type_raw == "Own Goal":
                        own_goal_counts[p_obj["id"]] = own_goal_counts.get(p_obj["id"], 0) + 1
                    elif ev_type_raw == "Penalty":
                        pen_goal_counts[p_obj["id"]] = pen_goal_counts.get(p_obj["id"], 0) + 1
                        scorer_counts[p_obj["id"]] = scorer_counts.get(p_obj["id"], 0) + 1
                        player_perf_acc[p_obj["id"]]["goals"] += 1
                    else:
                        open_goal_counts[p_obj["id"]] = open_goal_counts.get(p_obj["id"], 0) + 1
                        scorer_counts[p_obj["id"]] = scorer_counts.get(p_obj["id"], 0) + 1
                        player_perf_acc[p_obj["id"]]["goals"] += 1
                    if min_num <= 45:
                        if ev_cid == h_id:
                            ht_home_goals += 1
                        else:
                            ht_away_goals += 1
                    if ev.get("assist"):
                        assist_raw = _fix_mojibake(str(ev["assist"]).strip())
                        if assist_raw and assist_raw.lower() != "oyuncu":
                            a_obj = register_real_player(
                                int(ev["assistingPlayerId"]) if ev.get("assistingPlayerId") else None,
                                assist_raw,
                                ev_cid,
                                "Midfielder",
                                8,
                                allow_create=allow_ev_create,
                            )
                            if a_obj["id"] in real_players_by_id:
                                assist_pid = a_obj["id"]
                                assist_pname = a_obj["name"]
                                event_participants.setdefault(ev_cid, set()).add(a_obj["id"])
                                assist_counts[a_obj["id"]] = assist_counts.get(a_obj["id"], 0) + 1
                                player_perf_acc[a_obj["id"]]["assists"] += 1
                elif ev_type == "yellow_card":
                    yellow_set.add(p_obj["id"])
                    player_perf_acc[p_obj["id"]]["yc"] += 1
                elif ev_type == "red_card":
                    if "Second Yellow" in ev_type_raw or p_obj["id"] in yellow_set:
                        yellow_set.add(p_obj["id"])
                        ev_detail = "2. Sarıdan Kırmızı Kart"
                        for idx_back in range(len(gold_events) - 1, -1, -1):
                            prev_ev = gold_events[idx_back]
                            if prev_ev["minute"] != min_num:
                                break
                            if prev_ev["type"] == "yellow_card" and prev_ev["playerId"] == p_obj["id"]:
                                gold_events.pop(idx_back)
                                player_perf_acc[p_obj["id"]]["yc"] = max(
                                    0, player_perf_acc[p_obj["id"]]["yc"] - 1
                                )
                                break
                    red_set.add(p_obj["id"])
                    red_out_min.setdefault(p_obj["id"], min_num)
                    player_perf_acc[p_obj["id"]]["rc"] += 1

                gold_events.append({
                    "id": f"{gold_id}-ev-{ev_idx}",
                    "minute": min_num,
                    **({"addedTime": added_num} if added_num else {}),
                    "type": ev_type,
                    "clubId": ev_cid,
                    "playerId": p_obj["id"],
                    "playerName": p_obj["name"],
                    **({"assistPlayerId": assist_pid, "assistPlayerName": assist_pname} if assist_pid else {}),
                    "detail": ev_detail,
                })

        # Stats (parsed before ratings so position-aware SofaScore ratings can use real team metrics)
        raw_stats_list = (dm.get("statistics") or []) if dm else []
        home_stats_map: dict[str, Any] = {}
        away_stats_map: dict[str, Any] = {}
        for blk in raw_stats_list:
            b_name = str((blk.get("team") or {}).get("name") or "")
            b_cid = resolve_club_id(b_name, clubs_by_norm)
            target_map = home_stats_map if b_cid == h_id else away_stats_map
            for s_item in blk.get("statistics") or []:
                target_map[str(s_item.get("displayName") or "")] = s_item.get("value", 0)

        h_xg = float(home_stats_map.get("Expected Goals") or round(hs * 0.78 + 0.35, 2))
        a_xg = float(away_stats_map.get("Expected Goals") or round(as_ * 0.78 + 0.35, 2))
        # h_xg ve a_xg yukarıda hesaplandı (reyting motoru için)

        gold_stats: list[dict[str, Any]] = []
        if home_stats_map or away_stats_map:
            for api_disp, (s_key, tr_label, s_cat, unit) in STAT_META_BY_NAME.items():
                hv = home_stats_map.get(api_disp, 0)
                av = away_stats_map.get(api_disp, 0)
                h_num = float(hv or 0)
                a_num = float(av or 0)
                if unit == "%":
                    if h_num <= 1 and a_num <= 1 and (h_num > 0 or a_num > 0):
                        h_num = round(h_num * 100, 1)
                        a_num = round(a_num * 100, 1)
                    h_str = f"%{int(round(h_num))}" if h_num == int(h_num) else f"%{h_num}"
                    a_str = f"%{int(round(a_num))}" if a_num == int(a_num) else f"%{a_num}"
                else:
                    h_str = int(h_num) if h_num == int(h_num) else round(h_num, 2)
                    a_str = int(a_num) if a_num == int(a_num) else round(a_num, 2)
                gold_stats.append({
                    "key": s_key,
                    "label": tr_label,
                    "category": s_cat,
                    "homeValue": h_str,
                    "awayValue": a_str,
                    "homeNumeric": h_num,
                    "awayNumeric": a_num,
                    **({"unit": unit} if unit else {}),
                })
        else:
            gold_stats = [
                {"key": "expected_goals", "label": "Gol Beklentisi (xG)", "category": "Hücum & xG", "homeValue": round(hs * 0.78 + 0.3, 2), "awayValue": round(as_ * 0.78 + 0.3, 2), "homeNumeric": round(hs * 0.78 + 0.3, 2), "awayNumeric": round(as_ * 0.78 + 0.3, 2)},
                {"key": "possession", "label": "Topla Oynama (%)", "category": "Genel & Topla Oynama", "homeValue": "%52", "awayValue": "%48", "homeNumeric": 52, "awayNumeric": 48, "unit": "%"},
            ]

        # Shots (parsed before ratings so individual shots on target/blocked/missed feed rating)
        gold_shots: list[dict[str, Any]] = []
        player_shots_stats: dict[str, dict[str, Any]] = {}
        if dm:
            for side_key, cid, cname in (("homeTeam", h_id, h_club["name"]), ("awayTeam", a_id, a_club["name"])):
                allow_sh_create = cid not in clubs_with_real_lineups
                for sh_idx, sh in enumerate((dm.get(side_key) or {}).get("shots") or []):
                    sh_raw_name = _fix_mojibake(str(sh.get("playerName") or "").strip())
                    if not sh_raw_name or sh_raw_name.lower() == "oyuncu":
                        continue
                    p_obj = register_real_player(
                        None,
                        sh_raw_name,
                        cid,
                        "Forward",
                        9,
                        allow_create=allow_sh_create,
                    )
                    if p_obj["id"] not in real_players_by_id:
                        continue
                    outcome_raw = str(sh.get("outcome") or "Missed")
                    outcome_clean = outcome_raw if outcome_raw in ("Goal", "Saved", "Blocked", "Missed") else "Missed"
                    min_clean = int(re.sub(r"[^0-9]", "", str(sh.get("time") or "45").split("+")[0]) or 45)
                    sh_xg = 0.34 if outcome_clean == "Goal" else (0.14 if outcome_clean == "Saved" else 0.08)
                    player_perf_acc[p_obj["id"]]["shots"] += 1
                    event_participants.setdefault(cid, set()).add(p_obj["id"])
                    pst = player_shots_stats.setdefault(
                        p_obj["id"], {"total": 0, "on_target": 0, "blocked": 0, "missed": 0, "xg": 0.0}
                    )
                    pst["total"] += 1
                    pst["xg"] += sh_xg
                    if outcome_clean in ("Goal", "Saved"):
                        pst["on_target"] += 1
                    elif outcome_clean == "Blocked":
                        pst["blocked"] += 1
                    else:
                        pst["missed"] += 1
                    gold_shots.append({
                        "id": f"{gold_id}-sh-{cid}-{sh_idx}",
                        "minute": min_clean,
                        "clubId": cid,
                        "playerId": p_obj["id"],
                        "playerName": p_obj["name"],
                        "xG": sh_xg,
                        "psxG": 0.68 if outcome_clean == "Goal" else (0.24 if outcome_clean == "Saved" else 0),
                        "goalTarget": _normalize_goal_target(sh.get("goalTarget"), outcome_clean),
                        "outcome": outcome_clean,
                        "bodyPart": "Sağ Ayak",
                        "distanceMeters": 14,
                    })

        box_score: list[dict[str, Any]] = []
        match_gk_ids: dict[str, str] = {}

        def _team_ctx(cid: str) -> tuple[int, int, float, float, dict[str, Any], float]:
            if cid == h_id:
                ts = home_stats_map
                tg, og, txg, oxg = hs, as_, h_xg, a_xg
            else:
                ts = away_stats_map
                tg, og, txg, oxg = as_, hs, a_xg, h_xg
            tp = float(ts.get("Total passes") or 0)
            sp = float(ts.get("Successful passes") or 0)
            p_acc = round((sp / tp) * 100.0, 1) if tp > 0 else 80.5
            return tg, og, txg, oxg, ts, p_acc

        def build_side(team_key: str, cid: str, cname: str) -> tuple[str, list[list[dict[str, Any]]]]:
            side_data = lineup_json.get(team_key) if isinstance(lineup_json.get(team_key), dict) else {}
            formation = str(side_data.get("formation") or "4-2-3-1")
            raw_matrix = side_data.get("initialLineup") or []
            matrix: list[list[dict[str, Any]]] = []
            seen_in_box: set[str] = set()
            t_goals, o_goals, t_xg, o_xg, t_stats, t_pass_acc = _team_ctx(cid)
            slot_counter = 0

            for row in raw_matrix:
                row_nodes: list[dict[str, Any]] = []
                for node in row:
                    p_raw_name = str(node.get("name") or "Oyuncu")
                    p_num = int(node.get("number") or 0)
                    p_pos = str(node.get("position") or "Midfielder")
                    p_obj = register_real_player(
                        int(node["id"]) if node.get("id") else None,
                        p_raw_name,
                        cid,
                        p_pos,
                        p_num,
                    )
                    pid = p_obj["id"]
                    seen_in_box.add(pid)
                    slot_counter += 1
                    g_cnt = scorer_counts.get(pid, 0)
                    a_cnt = assist_counts.get(pid, 0)
                    yc = pid in yellow_set
                    rc = pid in red_set
                    sub_min = sub_out_min.get(pid)
                    sent_off_min = red_out_min.get(pid)
                    mins_played = min(x for x in (sub_min, sent_off_min, 90) if x is not None)
                    pos_tr, pos_grp = _map_pos(p_pos)
                    if pos_grp == "GK" and cid not in match_gk_ids:
                        match_gk_ids[cid] = pid

                    p_sh = player_shots_stats.get(pid)
                    rating = _compute_sofascore_match_rating(
                        api_mid=api_mid,
                        player_id=pid,
                        slot_idx=slot_counter,
                        pos_group=pos_grp,
                        mins_played=mins_played,
                        is_starter=True,
                        open_goals=open_goal_counts.get(pid, 0),
                        pen_goals=pen_goal_counts.get(pid, 0),
                        own_goals=own_goal_counts.get(pid, 0),
                        assists=a_cnt,
                        shot_info=p_sh,
                        yellow_card=yc,
                        red_card=rc,
                        sub_min=sub_min,
                        sent_off_min=sent_off_min,
                        team_goals=t_goals,
                        opp_goals=o_goals,
                        team_xg=t_xg,
                        opp_xg=o_xg,
                        team_stats=t_stats,
                    )

                    if has_real_detail:
                        acc = player_perf_acc[pid]
                        w_m = float(max(20, mins_played))
                        acc["games"] += 1
                        acc["minutes"] += mins_played
                        acc["rating_sum"] += rating * w_m
                        acc["rating_weight"] = acc.get("rating_weight", 0.0) + w_m

                    row_nodes.append({
                        "playerId": pid,
                        "name": p_obj["name"],
                        **({"photoUrl": photo_map[pid]} if pid in photo_map else {}),
                        "shirtNumber": p_num or p_obj["shirtNumber"],
                        "position": pos_tr,
                        "matchRating": rating,
                        "goals": g_cnt,
                        "assists": a_cnt,
                        "yellowCard": yc,
                        "redCard": rc,
                        **({"substitutedMinute": sub_min} if sub_min else {}),
                    })
                    box_score.append({
                        "playerId": pid,
                        "playerName": p_obj["name"],
                        "clubId": cid,
                        "clubName": cname,
                        "position": pos_tr,
                        "minutesPlayed": mins_played,
                        "goals": g_cnt,
                        "assists": a_cnt,
                        "shots": p_sh["total"] if p_sh else g_cnt,
                        "xG": round(p_sh["xg"], 2) if p_sh else round(g_cnt * 0.42, 2),
                        "xA": round(a_cnt * 0.35 + (0 if pos_grp == "GK" else 0.06), 2),
                        "keyPasses": a_cnt + (0 if pos_grp == "GK" else 1 if rating >= 7.1 else 0),
                        "passAccuracy": t_pass_acc,
                        "tacklesWon": 2 if pos_grp == "DF" else (1 if pos_grp == "MF" else 0),
                        "matchRating": rating,
                    })
                if row_nodes:
                    matrix.append(row_nodes)

            # Include substitutes who entered the match in box_score & season player minutes
            for in_p, in_min in sub_in_records.get(cid, []):
                pid = in_p["id"]
                if pid in seen_in_box:
                    continue
                seen_in_box.add(pid)
                slot_counter += 1
                mins_played = max(1, 90 - in_min)
                sent_off_min = red_out_min.get(pid)
                if sent_off_min is not None and sent_off_min > in_min:
                    mins_played = max(1, sent_off_min - in_min)
                g_cnt = scorer_counts.get(pid, 0)
                a_cnt = assist_counts.get(pid, 0)
                pos_grp = str(in_p.get("positionGroup") or "MF")
                p_sh = player_shots_stats.get(pid)
                rating = _compute_sofascore_match_rating(
                    api_mid=api_mid,
                    player_id=pid,
                    slot_idx=slot_counter,
                    pos_group=pos_grp,
                    mins_played=mins_played,
                    is_starter=False,
                    open_goals=open_goal_counts.get(pid, 0),
                    pen_goals=pen_goal_counts.get(pid, 0),
                    own_goals=own_goal_counts.get(pid, 0),
                    assists=a_cnt,
                    shot_info=p_sh,
                    yellow_card=(pid in yellow_set),
                    red_card=(pid in red_set),
                    sub_min=None,
                    sent_off_min=sent_off_min,
                    team_goals=t_goals,
                    opp_goals=o_goals,
                    team_xg=t_xg,
                    opp_xg=o_xg,
                    team_stats=t_stats,
                )
                if has_real_detail:
                    acc = player_perf_acc[pid]
                    w_m = float(max(20, mins_played))
                    acc["games"] += 1
                    acc["minutes"] += mins_played
                    acc["rating_sum"] += rating * w_m
                    acc["rating_weight"] = acc.get("rating_weight", 0.0) + w_m
                box_score.append({
                    "playerId": pid,
                    "playerName": in_p["name"],
                    "clubId": cid,
                    "clubName": cname,
                    "position": in_p["positionMain"],
                    "minutesPlayed": mins_played,
                    "goals": g_cnt,
                    "assists": a_cnt,
                    "shots": p_sh["total"] if p_sh else g_cnt,
                    "xG": round(p_sh["xg"], 2) if p_sh else round(g_cnt * 0.38, 2),
                    "xA": round(a_cnt * 0.32, 2),
                    "keyPasses": a_cnt,
                    "passAccuracy": t_pass_acc,
                    "tacklesWon": 1 if pos_grp in ("DF", "MF") else 0,
                    "matchRating": rating,
                })
            return formation, matrix

        h_form, h_matrix = build_side("homeTeam", h_id, h_club["name"])
        a_form, a_matrix = build_side("awayTeam", a_id, a_club["name"])

        # Reconstruct box_score from real events & shots when API omitted 2D lineup (e.g. early rounds 3 & 5)
        if has_real_detail and not h_matrix and not a_matrix:
            for cid, cname in ((h_id, h_club["name"]), (a_id, a_club["name"])):
                t_goals, o_goals, t_xg, o_xg, t_stats, t_pass_acc = _team_ctx(cid)
                sub_in_map = {sp["id"]: smin for sp, smin in sub_in_records.get(cid, [])}
                slot_counter = 0
                for pid in sorted(event_participants.get(cid, set())):
                    p_obj = real_players_by_id.get(pid)
                    if not p_obj:
                        continue
                    slot_counter += 1
                    in_min = sub_in_map.get(pid)
                    is_starter = in_min is None
                    sub_min = sub_out_min.get(pid)
                    sent_off_min = red_out_min.get(pid)
                    if is_starter:
                        mins_played = min(x for x in (sub_min, sent_off_min, 90) if x is not None)
                    else:
                        end_min = sent_off_min if (sent_off_min and sent_off_min > in_min) else 90
                        mins_played = max(1, end_min - in_min)
                    g_cnt = scorer_counts.get(pid, 0)
                    a_cnt = assist_counts.get(pid, 0)
                    pos_grp = str(p_obj.get("positionGroup") or "MF")
                    p_sh = player_shots_stats.get(pid)
                    rating = _compute_sofascore_match_rating(
                        api_mid=api_mid,
                        player_id=pid,
                        slot_idx=slot_counter,
                        pos_group=pos_grp,
                        mins_played=mins_played,
                        is_starter=is_starter,
                        open_goals=open_goal_counts.get(pid, 0),
                        pen_goals=pen_goal_counts.get(pid, 0),
                        own_goals=own_goal_counts.get(pid, 0),
                        assists=a_cnt,
                        shot_info=p_sh,
                        yellow_card=(pid in yellow_set),
                        red_card=(pid in red_set),
                        sub_min=sub_min,
                        sent_off_min=sent_off_min,
                        team_goals=t_goals,
                        opp_goals=o_goals,
                        team_xg=t_xg,
                        opp_xg=o_xg,
                        team_stats=t_stats,
                    )
                    acc = player_perf_acc[pid]
                    w_m = float(max(20, mins_played))
                    acc["games"] += 1
                    acc["minutes"] += mins_played
                    acc["rating_sum"] += rating * w_m
                    acc["rating_weight"] = acc.get("rating_weight", 0.0) + w_m
                    box_score.append({
                        "playerId": pid,
                        "playerName": p_obj["name"],
                        "clubId": cid,
                        "clubName": cname,
                        "position": p_obj["positionMain"],
                        "minutesPlayed": mins_played,
                        "goals": g_cnt,
                        "assists": a_cnt,
                        "shots": p_sh["total"] if p_sh else g_cnt,
                        "xG": round(p_sh["xg"], 2) if p_sh else round(g_cnt * 0.38, 2),
                        "xA": round(a_cnt * 0.32, 2),
                        "keyPasses": a_cnt,
                        "passAccuracy": t_pass_acc,
                        "tacklesWon": 1 if pos_grp in ("DF", "MF") else 0,
                        "matchRating": rating,
                    })

        # Predictions
        preds = (dm.get("predictions") or {}) if dm else {}
        pre_list = preds.get("prematch") or []
        last_pre = pre_list[-1]["probabilities"] if pre_list else {"home": "42%", "draw": "26%", "away": "32%"}
        p_h = _parse_pct(last_pre.get("home"))
        p_d = _parse_pct(last_pre.get("draw"))
        p_a = max(1, 100 - p_h - p_d)
        actual = "1" if hs > as_ else "X" if hs == as_ else "2"
        p_pick = "1" if p_h >= p_d and p_h >= p_a else "2" if p_a >= p_h and p_a >= p_d else "X"
        ovec = (1, 0, 0) if actual == "1" else (0, 1, 0) if actual == "X" else (0, 0, 1)
        brier_p = round((((p_h / 100) - ovec[0]) ** 2 + ((p_d / 100) - ovec[1]) ** 2 + ((p_a / 100) - ovec[2]) ** 2) / 3, 2)

        live_raw = preds.get("live") or []
        live_probs: list[dict[str, Any]] = []
        if live_raw:
            step = max(1, round(90 / max(1, len(live_raw))))
            for idx, lp in enumerate(live_raw):
                pr = lp.get("probabilities") or {}
                live_probs.append({
                    "minute": min(90, idx * step),
                    "homeWin": _parse_pct(pr.get("home")),
                    "draw": _parse_pct(pr.get("draw")),
                    "awayWin": _parse_pct(pr.get("away")),
                })
            live_probs[-1]["minute"] = 90
        else:
            live_probs = [
                {"minute": 0, "homeWin": p_h, "draw": p_d, "awayWin": p_a},
                {"minute": 90, "homeWin": 100 if actual == "1" else 0, "draw": 100 if actual == "X" else 0, "awayWin": 100 if actual == "2" else 0},
            ]

        raw_pair_clips = hl_clips_by_api_id.get(api_mid) or hl_clips_by_pair.get((h_id, a_id)) or []
        tr_open_hl_clips: list[dict[str, str]] = []
        for clip in raw_pair_clips:
            vid = extract_youtube_id(clip["embedUrl"])
            if vid and yt_tr_checks.get(vid) is False:
                continue
            tr_open_hl_clips.append(clip)

        cached_hl = cached_hl_by_gold_id.get(gold_id)
        merged_clips: list[dict[str, str]] = []
        seen_clip_urls: set[str] = set()
        if isinstance(cached_hl, dict):
            for c_item in cached_hl.get("clips") or []:
                eu = str(c_item.get("embedUrl") or "")
                if eu and eu not in seen_clip_urls:
                    seen_clip_urls.add(eu)
                    merged_clips.append({
                        "title": str(c_item.get("title") or "Maç Özeti"),
                        "embedUrl": eu,
                        "category": str(c_item.get("category") or "match-highlights"),
                    })
        for c_item in sorted(tr_open_hl_clips, key=lambda x: 0 if x["category"] == "match-highlights" else 1):
            eu = c_item["embedUrl"]
            if eu and eu not in seen_clip_urls:
                seen_clip_urls.add(eu)
                merged_clips.append({
                    "title": c_item["title"],
                    "embedUrl": eu,
                    "category": c_item["category"],
                })

        merged_clips.sort(key=lambda x: 0 if x["category"] == "match-highlights" else 1)

        if merged_clips:
            hl_embed = (cached_hl.get("embedUrl") if isinstance(cached_hl, dict) else None) or merged_clips[0]["embedUrl"]
            main_vid = extract_youtube_id(hl_embed)
            hl_img = (
                (cached_hl.get("imgUrl") if isinstance(cached_hl, dict) else None)
                or (f"https://i.ytimg.com/vi/{main_vid}/hqdefault.jpg" if main_vid else "")
            )
            updated_highlights += 1
        else:
            hl_embed = ""
            hl_img = ""

        venue_obj = (dm.get("venue") or {}) if dm else {}
        ref_obj = (dm.get("referee") or {}) if dm else {}
        fc_obj = (dm.get("forecast") or {}) if dm else {}
        cap_str = str(venue_obj.get("capacity") or "18000")
        cap_int = int(re.sub(r"[^0-9]", "", cap_str) or 18000)
        h_xg = float(home_stats_map.get("Expected Goals") or round(hs * 0.78 + 0.35, 2))
        a_xg = float(away_stats_map.get("Expected Goals") or round(as_ * 0.78 + 0.35, 2))
        # h_xg ve a_xg yukarıda hesaplandı (reyting motoru için)

        if has_real_detail and (home_stats_map or away_stats_map):
            h_poss = float(home_stats_map.get("Possession") or 0.5)
            a_poss = float(away_stats_map.get("Possession") or 0.5)
            h_poss = h_poss * 100 if h_poss <= 1 else h_poss
            a_poss = a_poss * 100 if a_poss <= 1 else a_poss

            hd = _club_dna(h_id)
            hd["matches"] += 1
            hd["xg_for"] += h_xg
            hd["xg_against"] += a_xg
            hd["goals_for"] += hs
            hd["poss_sum"] += h_poss
            hd["final_third_sum"] += float(home_stats_map.get("Passes Into Final Third") or 0)
            hd["total_pass_sum"] += float(home_stats_map.get("Total passes") or 1)
            hd["long_pass_sum"] += float(home_stats_map.get("Long Passes") or 0)
            hd["tackles_sum"] += float(home_stats_map.get("Tackles") or 0)
            hd["interceptions_sum"] += float(home_stats_map.get("Interceptions") or 0)

            ad = _club_dna(a_id)
            ad["matches"] += 1
            ad["xg_for"] += a_xg
            ad["xg_against"] += h_xg
            ad["goals_for"] += as_
            ad["poss_sum"] += a_poss
            ad["final_third_sum"] += float(away_stats_map.get("Passes Into Final Third") or 0)
            ad["total_pass_sum"] += float(away_stats_map.get("Total passes") or 1)
            ad["long_pass_sum"] += float(away_stats_map.get("Long Passes") or 0)
            ad["tackles_sum"] += float(away_stats_map.get("Tackles") or 0)
            ad["interceptions_sum"] += float(away_stats_map.get("Interceptions") or 0)

            for gk_cid, conceded, opp_xg, saves_key in (
                (h_id, as_, a_xg, home_stats_map.get("Goalkeeper saves")),
                (a_id, hs, h_xg, away_stats_map.get("Goalkeeper saves")),
            ):
                gk_pid = match_gk_ids.get(gk_cid)
                if gk_pid:
                    gka = gk_acc.setdefault(gk_pid, {"matches": 0, "saves": 0, "conceded": 0, "opp_xg": 0.0, "clean_sheets": 0})
                    gka["matches"] += 1
                    gka["saves"] += int(float(saves_key or 0))
                    gka["conceded"] += conceded
                    gka["opp_xg"] += opp_xg
                    if conceded == 0:
                        gka["clean_sheets"] += 1

        real_matches_gold.append({
            "id": gold_id,
            "round": round_num,
            "season": "2026/27",
            "date": date_str,
            "kickoffTime": time_str,
            "venue": venue_obj.get("name") or h_club["stadium"],
            "attendance": cap_int,
            "referee": _format_referee_name(ref_obj.get("name")),
            "forecast": _format_forecast_tr(fc_obj),
            "homeClubId": h_id,
            "homeClubName": h_club["name"],
            "awayClubId": a_id,
            "awayClubName": a_club["name"],
            "homeScore": hs,
            "awayScore": as_,
            "halfTimeScore": f"{ht_home_goals}-{ht_away_goals}" if has_real_detail else f"{hs // 2}-{as_ // 2}",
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
            "prematch": {
                "poisson": {
                    "homeWinProb": p_h,
                    "drawProb": p_d,
                    "awayWinProb": p_a,
                    "expectedHomeGoals": round(h_xg, 2),
                    "expectedAwayGoals": round(a_xg, 2),
                    "mostLikelyScore": f"{hs}-{as_}",
                    "over25Prob": min(88, max(35, int((h_xg + a_xg) * 25))),
                },
                "api": {
                    "homeWinProb": p_h,
                    "drawProb": p_d,
                    "awayWinProb": p_a,
                    "provider": "Highlightly Prematch ML Modeli",
                },
                "actualOutcome": actual,
                "poissonCorrect": p_pick == actual,
                "apiCorrect": p_pick == actual,
                "poissonBrierScore": brier_p,
                "apiBrierScore": brier_p,
            },
            "liveProbabilities": live_probs,
            "highlightEmbedUrl": hl_embed,
            "highlightImgUrl": hl_img,
            "highlightClips": merged_clips,
        })

    # 5) Finalize players.json & clubs.json squads (real Highlightly squads replace fake seed squads!)
    final_players: list[dict[str, Any]] = []
    for p in real_players_by_id.values():
        acc = player_perf_acc.get(p["id"], {})
        games = max(1, acc.get("games", 0))
        mins = max(90, acc.get("minutes", 0))
        goals = acc.get("goals", 0)
        assists = acc.get("assists", 0)
        w_tot = acc.get("rating_weight", 0.0)
        avg_r = round(acc["rating_sum"] / w_tot, 2) if w_tot > 0 else 6.50
        p["gamesPlayed"] = acc.get("games", 1)
        p["minutesPlayed"] = acc.get("minutes", 90)
        p["goals"] = goals
        p["assists"] = assists
        p["yellowCards"] = acc.get("yc", 0)
        p["redCards"] = acc.get("rc", 0)
        p["xG"] = round(goals * 0.78 + acc.get("shots", 0) * 0.08, 2)
        p["xA"] = round(assists * 0.72 + games * 0.12, 2)
        p["avgMatchRating"] = avg_r
        p["per90Goals"] = round(goals * (90 / mins), 2)
        p["per90Assists"] = round(assists * (90 / mins), 2)
        p["keyPassesPer90"] = round(0.7 + assists * 0.4, 2)
        if p["positionGroup"] == "GK" and p["id"] in gk_acc:
            gka = gk_acc[p["id"]]
            total_faced = max(1, gka["saves"] + gka["conceded"])
            p["cleanSheets"] = gka["clean_sheets"]
            p["savePercentage"] = round((gka["saves"] / total_faced) * 100, 1)
            p["PSxG_plus_minus"] = round(gka["opp_xg"] - gka["conceded"], 1)
        p["perClub"] = [
            {
                "clubId": p["clubId"],
                "clubName": p["clubName"],
                "competition": "Süper Lig",
                "competitionType": "national league",
                "seasonRange": "2026/27",
                "games": p["gamesPlayed"],
                "minutes": p["minutesPlayed"],
                "goals": goals,
                "assists": assists,
                "avgRating": avg_r,
            }
        ]
        if p["id"] in player_profiles_by_id:
            _apply_real_player_profile(p, player_profiles_by_id[p["id"]], clubs_by_norm, clubs_by_id)
        if p["id"] in player_stats_by_id:
            _apply_real_player_statistics(p, player_stats_by_id[p["id"]], clubs_by_norm)
        final_players.append(p)

    # Keep seed players ONLY for Super Lig clubs that don't have a real lineup downloaded yet
    for sp in seed_players_list:
        cid = sp["clubId"]
        if not str(sp.get("id", "")).startswith("hl-") and cid not in clubs_with_real_lineups and cid in active_super_lig_ids:
            final_players.append(sp)

    # Apply resolved Wikipedia / Highlightly player portraits (migrating legacy slug keys to canonical IDs)
    cache_photos = media_cache.setdefault("player_photos", {})
    cache_dirty = False
    for p in final_players:
        p_photo = _resolve_photo_url(p)
        if p_photo:
            p["photoUrl"] = p_photo
            if cache_photos.get(p["id"]) != p_photo:
                cache_photos[p["id"]] = p_photo
                cache_dirty = True
        else:
            p.pop("photoUrl", None)

    valid_player_ids = {p["id"] for p in final_players}
    stale_keys = [k for k in list(cache_photos.keys()) if not k.startswith("hl-") and k not in valid_player_ids]
    if stale_keys:
        for sk in stale_keys:
            del cache_photos[sk]
        cache_dirty = True
    if cache_dirty:
        save_media_cache(media_cache)

    # Apply real PNG team logos globally across clubs and standings
    for c in clubs_list:
        if c["id"] in club_logos:
            c["logo"] = club_logos[c["id"]]
    for row in standings_doc.get("standings", []):
        if row.get("clubId") in club_logos:
            row["logo"] = club_logos[row["clubId"]]

    # Rebuild squads & fixtures for clubs
    for c in clubs_list:
        c["fixtures"] = []
        if c["id"] in clubs_with_real_lineups or c.get("isSuperLig"):
            club_players = [p for p in final_players if p["clubId"] == c["id"]]
            c["squad"] = sorted(
                [
                    {
                        "playerId": p["id"],
                        "name": p["name"],
                        **({"photoUrl": p["photoUrl"]} if p.get("photoUrl") else {}),
                        "shirtNumber": p["shirtNumber"],
                        "positionMain": p["positionMain"],
                        "positionGroup": p["positionGroup"],
                        "age": p["age"],
                        "citizenship": p["citizenship"],
                        "foot": p["foot"],
                        "contractExpiry": p["contractExpiry"],
                        "currentMarketValueEur": p["currentMarketValueEur"],
                        "avgMatchRating": p["avgMatchRating"],
                        "gamesPlayed": p["gamesPlayed"],
                        "goals": p["goals"],
                        "assists": p["assists"],
                        "xG": p["xG"],
                        "injuryRisk": p["injuryRisk"],
                        "missedGamesTotal": (
                            sum(r["missedGames"] for r in p["injuries"]["anatomyRegions"].values())
                            + sum(s["missedGames"] for s in p["injuries"]["systemicRecords"])
                        ),
                    }
                    for p in club_players
                ],
                key=lambda m: m["currentMarketValueEur"],
                reverse=True,
            )
            if club_players:
                c["totalMarketValueEur"] = sum(
                    p["currentMarketValueEur"] for p in club_players if p["currentMarketValueEur"] > 0
                )
                ages_known = [p["age"] for p in club_players if p["age"] > 0]
                c["averageAge"] = round(sum(ages_known) / len(ages_known), 1) if ages_known else 0
            dna = club_dna_acc.get(c["id"])
            if dna and dna["matches"] > 0:
                mcnt = dna["matches"]
                poss = round(dna["poss_sum"] / mcnt, 1)
                xg_f_avg = dna["xg_for"] / mcnt
                xg_a_avg = dna["xg_against"] / mcnt
                total_p = max(1.0, dna["total_pass_sum"])
                f3_ratio = min(89.0, max(35.0, round((dna["final_third_sum"] / total_p) * 300, 1)))
                long_ratio = dna["long_pass_sum"] / total_p
                def_actions = (dna["tackles_sum"] + dna["interceptions_sum"]) / mcnt
                ppda_val = round(max(6.2, min(14.8, 14.2 - def_actions * 0.22)), 1)
                # Scale xG to season games played for consistency with goalsFor
                played_season = next((r["overall"]["played"] for r in standings_doc["standings"] if r["clubId"] == c["id"]), mcnt)
                c["xGFor"] = round(xg_f_avg * played_season, 1)
                c["xGAgainst"] = round(xg_a_avg * played_season, 1)
                c["goalsMinusXg"] = round(dna["goals_for"] - dna["xg_for"], 1)
                c["possessionAvg"] = poss
                c["finalThirdPassIntensity"] = f3_ratio
                c["ppda"] = ppda_val
                c["playStyle"] = (
                    "Dikine Baskı" if poss >= 53.0 and ppda_val <= 9.8
                    else "Uzun Top / Geçiş" if long_ratio >= 0.14 or poss < 47.0
                    else "Kısır Pas"
                )
        else:
            c["squad"] = []

    # Attach real fixtures & last-5 recentMatches from all 99 real finished matches
    if real_matches_gold:
        latest_round = max(m["round"] for m in real_matches_gold)
        standings_doc["currentRound"] = latest_round

        for m in real_matches_gold:
            hc = clubs_by_id.get(m["homeClubId"])
            ac = clubs_by_id.get(m["awayClubId"])
            h_res = "W" if m["homeScore"] > m["awayScore"] else "D" if m["homeScore"] == m["awayScore"] else "L"
            a_res = "W" if m["awayScore"] > m["homeScore"] else "D" if m["homeScore"] == m["awayScore"] else "L"
            if hc:
                hc["fixtures"].append({
                    "matchId": m["id"], "round": m["round"], "date": m["date"], "isHome": True,
                    "opponentClubId": m["awayClubId"], "opponentName": m["awayClubName"],
                    "opponentShortName": ac["shortName"] if ac else m["awayClubId"][:3].upper(),
                    "homeScore": m["homeScore"], "awayScore": m["awayScore"], "result": h_res,
                })
            if ac:
                ac["fixtures"].append({
                    "matchId": m["id"], "round": m["round"], "date": m["date"], "isHome": False,
                    "opponentClubId": m["homeClubId"], "opponentName": m["homeClubName"],
                    "opponentShortName": hc["shortName"] if hc else m["homeClubId"][:3].upper(),
                    "homeScore": m["homeScore"], "awayScore": m["awayScore"], "result": a_res,
                })

        for row in standings_doc["standings"]:
            cid = row["clubId"]
            club_fx = (clubs_by_id.get(cid) or {}).get("fixtures", [])[:5]
            row["form"] = [fx["result"] for fx in club_fx]
            row["recentMatches"] = [
                {
                    "matchId": fx["matchId"],
                    "result": fx["result"],
                    "opponentClubId": fx["opponentClubId"],
                    "opponentName": fx["opponentName"],
                    "score": f"{fx['homeScore']}-{fx['awayScore']}",
                    "isHome": fx["isHome"],
                }
                for fx in club_fx
            ]

    # Keep only valid clubIds for links while preserving foreign transfer & market history
    valid_club_ids = {c["id"] for c in clubs_list}
    for p in final_players:
        for tr in p.get("transfers", []):
            if tr.get("fromClubId") not in valid_club_ids:
                tr["fromClubId"] = ""
            if tr.get("toClubId") not in valid_club_ids:
                tr["toClubId"] = ""
        for rum in p.get("rumours", []):
            if rum.get("clubId") not in valid_club_ids:
                rum["clubId"] = ""
        for pt in p.get("marketValueHistory", []):
            if pt.get("clubId") not in valid_club_ids:
                pt["clubId"] = ""
        for pc in p.get("perClub", []):
            if pc.get("clubId") not in valid_club_ids:
                pc["clubId"] = ""

    standings_path.write_text(json.dumps(standings_doc, indent=2, ensure_ascii=False), encoding="utf-8")
    clubs_path.write_text(json.dumps(clubs_list, indent=2, ensure_ascii=False), encoding="utf-8")
    players_path.write_text(json.dumps(final_players, indent=2, ensure_ascii=False), encoding="utf-8")
    matches_path.write_text(json.dumps(real_matches_gold, indent=2, ensure_ascii=False), encoding="utf-8")

    # 6) Build sync-status.json for frontend transparency & live status page
    tsi_tz = timezone(timedelta(hours=3))
    now_tsi = datetime.now(tsi_tz)
    standings_doc["updatedAt"] = now_tsi.isoformat()
    standings_path.write_text(json.dumps(standings_doc, indent=2, ensure_ascii=False), encoding="utf-8")

    rounds_map: dict[int, list[dict[str, Any]]] = {}
    detailed_ids: set[str] = set()
    real_highlights_count = 0

    for m in real_matches_gold:
        has_lineup = bool(m["initialLineup"]["home"]) and bool(m["initialLineup"]["away"])
        api_lineup_missing = len(m["stats"]) >= 10 and not has_lineup
        has_full = len(m["stats"]) >= 10 and (
            has_lineup or len(m["events"]) > 0 or len(m["shots"]) > 0
        )
        has_hl = bool(m.get("highlightEmbedUrl")) and "jfKfPfyJRdk" not in m["highlightEmbedUrl"]
        if has_full:
            detailed_ids.add(m["id"])
        if has_hl:
            real_highlights_count += 1
        rounds_map.setdefault(m["round"], []).append({
            "id": m["id"],
            "date": m["date"],
            "homeClubId": m["homeClubId"],
            "homeClubName": m["homeClubName"],
            "awayClubId": m["awayClubId"],
            "awayClubName": m["awayClubName"],
            "homeScore": m["homeScore"],
            "awayScore": m["awayScore"],
            "hasFullDetails": has_full,
            "hasLineup": has_lineup,
            "apiLineupMissing": api_lineup_missing,
            "hasHighlight": has_hl,
            "statsCount": len(m["stats"]),
            "shotsCount": len(m["shots"]),
            "eventsCount": len(m["events"]),
        })

    round_summaries = []
    for r_num in sorted(rounds_map.keys(), reverse=True):
        m_items = rounds_map[r_num]
        round_summaries.append({
            "round": r_num,
            "totalMatches": len(m_items),
            "detailedMatches": sum(1 for x in m_items if x["hasFullDetails"]),
            "matches": m_items,
        })

    club_coverage = []
    for row in standings_doc["standings"]:
        cid = row["clubId"]
        c_obj = clubs_by_id.get(cid)
        c_matches = [m for m in real_matches_gold if m["homeClubId"] == cid or m["awayClubId"] == cid]
        club_coverage.append({
            "clubId": cid,
            "clubName": c_obj["name"] if c_obj else row["clubName"],
            "squadCount": len(c_obj["squad"]) if c_obj else 0,
            "hasRealSquad": cid in clubs_with_real_lineups,
            "playedMatches": len(c_matches),
            "detailedMatches": sum(1 for m in c_matches if m["id"] in detailed_ids),
        })

    total_finished = len(real_matches_gold)
    detailed_cnt = len(detailed_ids)
    bronze_files_cnt = (
        len([p for p in BRONZE_DIR.rglob("*.json") if p.name != "manifest.json"])
        if BRONZE_DIR.exists()
        else 0
    )

    # Yaklaşan / henüz tamamlanmamış maçların başlama saatlerini çıkar (maç sonrası tetikleyici için)
    upcoming_by_id: dict[int, dict[str, Any]] = {}
    matches_bronze_dir = BRONZE_DIR / "matches"
    if matches_bronze_dir.exists():
        for fpath in sorted(matches_bronze_dir.glob(f"matches_{SUPER_LIG_ID}_*.json")):
            try:
                raw_m = json.loads(fpath.read_text(encoding="utf-8"))
            except Exception:
                continue
            for m in unwrap_data(raw_m):
                if not isinstance(m, dict) or m.get("id") is None or not m.get("date"):
                    continue
                if (m.get("state") or {}).get("description") == "Finished":
                    continue
                upcoming_by_id[int(m["id"])] = m

    upcoming_sorted = sorted(upcoming_by_id.values(), key=lambda m: str(m.get("date") or ""))
    upcoming_kickoffs = []
    for m in upcoming_sorted[:25]:
        raw_date = str(m.get("date") or "")
        date_tsi = raw_date[:10]
        time_tsi = raw_date[11:16] if len(raw_date) >= 16 else "19:00"
        try:
            dt_utc = datetime.fromisoformat(raw_date.replace("Z", "+00:00"))
            if dt_utc.tzinfo is None:
                dt_utc = dt_utc.replace(tzinfo=timezone.utc)
            dt_tsi = dt_utc.astimezone(tsi_tz)
            date_tsi = dt_tsi.strftime("%Y-%m-%d")
            time_tsi = dt_tsi.strftime("%H:%M")
        except ValueError:
            pass

        r_match = re.search(r"(\d+)$", str(m.get("round") or ""))
        r_num = int(r_match.group(1)) if r_match else (standings_doc.get("currentRound", 11) + 1)

        ht_raw = m.get("homeTeam") or {}
        at_raw = m.get("awayTeam") or {}
        ht_name = str(ht_raw.get("name") or "")
        at_name = str(at_raw.get("name") or "")
        hid = resolve_club_id(ht_name, clubs_by_norm) or normalize_name(ht_name).replace(" ", "-")
        aid = resolve_club_id(at_name, clubs_by_norm) or normalize_name(at_name).replace(" ", "-")
        h_disp = clubs_by_id[hid]["name"] if hid in clubs_by_id else ht_name
        a_disp = clubs_by_id[aid]["name"] if aid in clubs_by_id else at_name

        st_obj = m.get("state") or {}
        sc_raw = str((st_obj.get("score") or {}).get("current") or "")
        sc_parts = [p.strip() for p in sc_raw.split("-")]
        hs_u = int(sc_parts[0]) if len(sc_parts) == 2 and sc_parts[0].isdigit() else 0
        as_u = int(sc_parts[1]) if len(sc_parts) == 2 and sc_parts[1].isdigit() else 0

        upcoming_kickoffs.append({
            "id": int(m["id"]),
            "round": r_num,
            "dateUtc": raw_date,
            "date": date_tsi,
            "kickoffTime": time_tsi,
            "homeClubId": hid,
            "homeClubName": h_disp,
            "home": ht_name,
            "awayClubId": aid,
            "awayClubName": a_disp,
            "away": at_name,
            "homeScore": hs_u,
            "awayScore": as_u,
            "state": str(st_obj.get("description") or ""),
            "clock": st_obj.get("clock"),
        })

    sync_status_doc = {
        "lastSyncedAt": now_tsi.strftime("%d.%m.%Y %H:%M TSİ"),
        "lastSyncedIso": now_tsi.isoformat(),
        "season": standings_doc.get("season", "2026/27"),
        "currentRound": standings_doc.get("currentRound", 11),
        "totalFinishedMatches": total_finished,
        "detailedMatchesCount": detailed_cnt,
        "pendingMatchesCount": max(0, total_finished - detailed_cnt),
        "completionPercent": round((detailed_cnt / total_finished) * 100, 1) if total_finished else 0.0,
        "highlightsCount": real_highlights_count,
        "clubsWithRealSquads": len(clubs_with_real_lineups),
        "totalPlayersCount": len(final_players),
        "bronzeFilesCount": bronze_files_cnt,
        "upcomingKickoffs": upcoming_kickoffs,
        "rounds": round_summaries,
        "clubCoverage": club_coverage,
    }
    sync_status_path = GOLD_DIR / "sync-status.json"
    sync_status_path.write_text(json.dumps(sync_status_doc, indent=2, ensure_ascii=False), encoding="utf-8")

    # 7) Push synthesized Gold datasets & initial live-snapshot to Turso if configured
    turso = TursoClient()
    if turso.enabled:
        try:
            for gname, gpath in (
                ("standings", standings_path),
                ("clubs", clubs_path),
                ("players", players_path),
                ("matches", matches_path),
                ("sync-status", sync_status_path),
            ):
                turso.upsert_gold(gname, gpath.read_text(encoding="utf-8"))

            live_snapshot = {
                "updatedAtTsi": now_tsi.strftime("%d.%m.%Y %H:%M TSİ"),
                "updatedAtIso": now_tsi.isoformat(),
                "lastTickEpoch": int(time.time()),
                "currentRound": standings_doc.get("currentRound", 11),
                "standings": standings_doc["standings"],
                "liveAndUpcoming": upcoming_kickoffs,
                "recentFinished": [
                    {
                        "id": m["id"],
                        "round": m["round"],
                        "date": m["date"],
                        "kickoffTime": m["kickoffTime"],
                        "homeClubId": m["homeClubId"],
                        "homeClubName": m["homeClubName"],
                        "awayClubId": m["awayClubId"],
                        "awayClubName": m["awayClubName"],
                        "homeScore": m["homeScore"],
                        "awayScore": m["awayScore"],
                        "state": "Finished",
                    }
                    for m in real_matches_gold[:18]
                ],
            }
            turso.upsert_gold("live-snapshot", json.dumps(live_snapshot, ensure_ascii=False))
        except Exception as exc:
            print(f"[Turso Gold Uyarısı] {exc}")

    return {
        "standings_rows": updated_standings,
        "highlights": updated_highlights,
        "total_real_matches": len(real_matches_gold),
        "detailed_matches": detailed_cnt,
        "real_squad_clubs": len(clubs_with_real_lineups),
        "total_players": len(final_players),
    }


def cmd_status(client: HighlightlyClient) -> None:
    statuses = client.get_key_statuses()
    print("=== Highlightly Çoklu API Anahtarı Kota Durumu ===")
    print(f"Base URL     : {client.base_url}")
    print(f"Auth Modu    : {client.auth_mode}")
    print(f"Kayıtlı Key  : {len(statuses)}")
    if not statuses:
        print("Uyarı        : backend/.env içinde henüz aktif API anahtarı tanımlı değil.")
    else:
        for s in statuses:
            state = "DOLU" if s.exhausted else "AKTİF"
            print(
                f"  #{s.index:<2} {s.fingerprint} -> Kullanılan: {s.used}/{s.safe_limit} "
                f"(Limit: {s.daily_limit}) | Kalan Güvenli: {s.remaining_safe} [{state}]"
            )
    print(f"Toplam Kalan Güvenli Kota (Bugün): {client.total_remaining_safe_quota()}")

    bronze_files = list(BRONZE_DIR.rglob("*.json")) if BRONZE_DIR.exists() else []
    print(f"Bronze Önbellek Dosyası           : {len(bronze_files)} JSON")


def cmd_sync(client: HighlightlyClient, season: str, league_id_override: str | None, run_build: bool) -> None:
    country = os.environ.get("SUPER_LIG_COUNTRY", "Turkey")
    league_hint = os.environ.get("SUPER_LIG_LEAGUE_NAME", "Süper Lig")

    if not client.keys:
        print("Hata: backend/.env içinde geçerli HIGHLIGHTLY_API_KEY_* tanımlanmamış.")
        sys.exit(1)

    league_id: int | str | None = league_id_override
    detected_season: str | None = None
    if not league_id:
        league_id, detected_season = find_super_lig_league_info(client, country, league_hint)

    active_season = detected_season or season

    if not league_id:
        print("Süper Lig leagueId bulunamadı.")
    else:
        print(f"[1/4] Süper Lig bulundu: leagueId={league_id}, season={active_season} (URL: {client.base_url}, auth: {client.auth_mode})")

        client.get(
            "/standings",
            params={"leagueId": league_id, "season": active_season},
            cache_group="standings",
            cache_name=f"standings_{league_id}_{active_season}",
        )

        all_api_matches: list[dict[str, Any]] = []
        page0 = client.get(
            "/matches",
            params={"leagueId": league_id, "season": active_season},
            cache_group="matches",
            cache_name=f"matches_{league_id}_{active_season}",
        )
        all_api_matches.extend(x for x in unwrap_data(page0) if isinstance(x, dict))

        total_count = 0
        if isinstance(page0, dict) and isinstance(page0.get("pagination"), dict):
            total_count = int(page0["pagination"].get("totalCount") or 0)

        for offset in (100, 200):
            if client.budget_stopped or (total_count and offset >= total_count):
                break
            page_n = client.get(
                "/matches",
                params={"leagueId": league_id, "season": active_season, "offset": offset},
                cache_group="matches",
                cache_name=f"matches_{league_id}_{active_season}_offset{offset}",
            )
            all_api_matches.extend(x for x in unwrap_data(page_n) if isinstance(x, dict))

        client.get(
            "/highlights",
            params={"leagueId": league_id, "season": active_season},
            cache_group="highlights",
            cache_name=f"highlights_{league_id}_{active_season}",
        )

        finished_matches = [
            m
            for m in all_api_matches
            if isinstance(m.get("state"), dict) and m["state"].get("description") == "Finished"
        ]
        finished_matches.sort(key=lambda m: str(m.get("date") or ""), reverse=True)
        print(f"[2/4] Toplam fikstür: {len(all_api_matches)}, Oynanmış (Finished) maç: {len(finished_matches)}")

        for m in finished_matches:
            if client.budget_stopped:
                break
            mid = m.get("id")
            if not mid:
                continue
            client.get(f"/matches/{mid}", cache_group="match_details", cache_name=f"match_{mid}")
            if client.budget_stopped:
                break
            client.get(f"/lineups/{mid}", cache_group="lineups", cache_name=f"lineup_{mid}")

    stats = merge_bronze_into_gold()
    print(
        f"[3/4] Özet -> Bu tur atılan API isteği: {client.requests_made_this_run}, "
        f"Önbellekten okunan: {client.cache_hits_this_run}, "
        f"Gold birleştirme: {stats}"
    )
    if client.budget_stopped:
        print(
            f"[Bilgi] Güvenli çalıştırma bütçesi ({client.run_budget} istek) dolduğu için duruldu. "
            "Kaldığınız yerden devam etmek için komutu tekrar çalıştırabilirsiniz."
        )

    if run_build:
        print("[4/4] web/ statik HTML derlemesi (npm run build) başlatılıyor...")
        subprocess.run("npm run build", cwd=WEB_DIR, shell=True, check=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="SiperLig Highlightly Veri Çekici")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("status", help="Kayıtlı API anahtarlarını ve kalan kotayı göster")

    sync_p = sub.add_parser("sync", help="Kota korumalı olarak verileri kademeli çek ve birleştir")
    sync_p.add_argument("--budget", type=int, default=None, help="Bu çalıştırmada maksimum canlı API isteği")
    sync_p.add_argument("--season", type=str, default=None, help="Sezon yılı (örn. 2026)")
    sync_p.add_argument("--league-id", type=str, default=None, help="Süper Lig ID'si biliniyorsa doğrudan verin")
    sync_p.add_argument("--build", action="store_true", help="Senkronizasyon sonrası web/ npm run build çalıştır")

    sub.add_parser("merge", help="İstek atmadan sadece Bronze önbelleğini Gold JSON'a aktar")

    args = parser.parse_args()
    client = HighlightlyClient(max_requests_per_run=getattr(args, "budget", None))

    if args.command == "status":
        cmd_status(client)
    elif args.command == "merge":
        res = merge_bronze_into_gold()
        print(f"Bronze -> Gold birleştirme tamamlandı: {res}")
    elif args.command == "sync":
        season = args.season or os.environ.get("SUPER_LIG_SEASON", "2026")
        cmd_sync(client, season=season, league_id_override=args.league_id, run_build=args.build)


if __name__ == "__main__":
    main()
