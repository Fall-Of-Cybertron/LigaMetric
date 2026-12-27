export type Locale = 'tr' | 'en' | 'de';

export const LOCALES: { code: Locale; label: string; name: string }[] = [
  { code: 'tr', label: 'TR', name: 'Türkçe' },
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'de', label: 'DE', name: 'Deutsch' },
];

const EXACT_TRANSLATIONS: Record<string, { en: string; de: string }> = {
  // Brand & Navigation
  'SÜPER LİG': { en: 'SÜPER LİG', de: 'SÜPER LİG' },
  'İstatistik & Analiz': { en: 'Statistics & Analytics', de: 'Statistik & Analyse' },
  'İstihbarat & Değer': { en: 'Statistics & Analytics', de: 'Statistik & Analyse' },
  'Süper Lig İstatistik & Analiz Merkezi': {
    en: 'Süper Lig Statistics & Analytics Center',
    de: 'Süper Lig Statistik- & Analysezentrum',
  },
  'Süper Lig İstihbarat Portalı': {
    en: 'Süper Lig Statistics & Analytics Center',
    de: 'Süper Lig Statistik- & Analysezentrum',
  },
  "Statik Gold JSON Mimarisi (`output: 'export'`)": {
    en: "Static Gold JSON Architecture (`output: 'export'`)",
    de: "Statische Gold-JSON-Architektur (`output: 'export'`)",
  },
  'Süper Lig İstihbarat & Transfermarkt Portalı': {
    en: 'Süper Lig Statistics & Analytics Center',
    de: 'Süper Lig Statistik- & Analysezentrum',
  },
  'Genel Bakış': { en: 'Overview', de: 'Übersicht' },
  'Lig Vitrini': { en: 'Overview', de: 'Übersicht' },
  'Puan Durumu': { en: 'Standings', de: 'Tabelle' },
  'Puan & Kulüpler': { en: 'Standings', de: 'Tabelle' },
  'Fikstür & Maçlar': { en: 'Fixtures & Matches', de: 'Spielplan & Spiele' },
  'Maç Merkezi': { en: 'Fixtures & Matches', de: 'Spielplan & Spiele' },
  'Maç Detayı →': { en: 'Match Details →', de: 'Spieldetails →' },
  'Maç Merkezi →': { en: 'Match Details →', de: 'Spieldetails →' },
  'Piyasa & Analiz': { en: 'Market & Analytics', de: 'Markt & Analyse' },
  'Transfer & Tahmin': { en: 'Market & Analytics', de: 'Markt & Analyse' },
  'Trendyol Süper Lig Fikstür & Maçlar': {
    en: 'Trendyol Süper Lig Fixtures & Matches',
    de: 'Trendyol Süper Lig Spielplan & Spiele',
  },
  'Süper Lig İstatistik, Kadro Değeri & Maç Analizleri': {
    en: 'Süper Lig Statistics, Squad Valuations & Match Analytics',
    de: 'Süper Lig Statistiken, Kaderwerte & Spielanalysen',
  },
  "Süper Lig'in En Değerli 10 Futbolcusu": {
    en: 'Top 10 Most Valuable Süper Lig Players',
    de: 'Die 10 wertvollsten Spieler der Süper Lig',
  },
  'Piyasa Değeri & Sözleşme Analizi': {
    en: 'Market Value & Contract Analytics',
    de: 'Marktwert- & Vertragsanalyse',
  },
  'Piyasa Değeri, Sözleşme Takvimi & Tahmin Analizi': {
    en: 'Market Value, Contract Schedule & Prediction Analytics',
    de: 'Marktwert, Vertragskalender & Prognoseanalyse',
  },
  'Sözleşmesi Bitecek Oyuncular, Transfer Gündemi & Model Performansı': {
    en: 'Expiring Contracts, Transfer News & Model Performance',
    de: 'Auslaufende Verträge, Transfernews & Modellleistung',
  },
  'Sözleşme Bitiş Takvimi': { en: 'Contract Expiry Schedule', de: 'Vertragsende-Kalender' },
  'Poisson Tahmin Modeli Doğruluk Analizi': {
    en: 'Poisson Prediction Model Accuracy Analysis',
    de: 'Poisson-Prognosemodell Genauigkeitsanalyse',
  },
  'Performans & Kariyer': { en: 'Performance & Career', de: 'Leistung & Karriere' },
  'Piyasa Değeri & Transferler': { en: 'Market Value & Transfers', de: 'Marktwert & Transfers' },
  'Sakatlık Geçmişi': { en: 'Injury History', de: 'Verletzungshistorie' },
  'Piyasa Değeri & Sözleşme Özeti': { en: 'Market Value & Contract Summary', de: 'Marktwert- & Vertragsübersicht' },
  'Sakatlık & Kondisyon Özeti': { en: 'Injury & Fitness Summary', de: 'Verletzungs- & Fitnessübersicht' },
  'Piyasa & Transferler Sekmesine Git': { en: 'Go to Market & Transfers Tab', de: 'Zum Tab Markt & Transfers' },
  'Sakatlık Geçmişi Sekmesine Git': { en: 'Go to Injury History Tab', de: 'Zum Tab Verletzungshistorie' },
  'Transfer Gündemi': { en: 'Transfer Market News', de: 'Transfermarkt-Gerüchte' },
  'Piyasa & Analiz →': { en: 'Market & Analytics →', de: 'Markt & Analyse →' },
  '2026 Süper Lig Sezon İstatistik Özeti': {
    en: '2026 Süper Lig Season Stats Summary',
    de: '2026 Süper Lig Saisonstatistik-Übersicht',
  },
  'Gol / xG': { en: 'Goals / xG', de: 'Tore / xG' },
  'Asist / xA': { en: 'Assists / xA', de: 'Vorlagen / xA' },
  'Disiplin': { en: 'Discipline', de: 'Disziplin' },
  'Oyuncu Profil Kategorileri': { en: 'Player Profile Sections', de: 'Spielerprofil-Kategorien' },
  'Toplam Kayıt': { en: 'Total Records', de: 'Einträge gesamt' },
  'Uzak Kalınan': { en: 'Days Missed', de: 'Ausfallzeit' },
  'Kaçırılan Maç': { en: 'Games Missed', de: 'Verpasste Spiele' },
  '. Hafta Görünümü': { en: ' · Round Overview', de: '. Spieltag Übersicht' },
  '. Hafta Maç Sonuçları': { en: ' · Round Match Results', de: '. Spieltag Ergebnisse' },
  'Oyuncu, kulüp, maç ara...': { en: 'Search player, club, match...', de: 'Spieler, Verein, Spiel suchen...' },
  'Kulüpler:': { en: 'Clubs:', de: 'Vereine:' },
  'Ana Sayfa': { en: 'Home', de: 'Start' },
  'Puan & Kulüp': { en: 'Table & Clubs', de: 'Tabelle' },
  'Maçlar': { en: 'Matches', de: 'Spiele' },
  'Piyasa': { en: 'Market', de: 'Markt' },
  'Ara': { en: 'Search', de: 'Suche' },
  'Vitrin': { en: 'Overview', de: 'Übersicht' },

  // Footer & Transparency
  'Veri Güncelliği Raporu': { en: 'Data Freshness Report', de: 'Datenaktualitätsbericht' },
  'Hakkımızda & Metodoloji': { en: 'About & Methodology', de: 'Über uns & Methodik' },
  'Gizlilik Politikası': { en: 'Privacy Policy', de: 'Datenschutz' },
  'Son Güncelleme:': { en: 'Last Updated:', de: 'Letztes Update:' },
  'Detaylı Maç:': { en: 'Detailed Matches:', de: 'Detailspiele:' },
  'Canlı Veri Şeffaflık & Senkronizasyon Raporu': {
    en: 'Live Data Transparency & Sync Report',
    de: 'Live-Datentransparenz & Sync-Bericht',
  },
  'Veri Güncelliği, Hakkımızda & Gizlilik İlkeleri': {
    en: 'Data Freshness, About & Privacy Principles',
    de: 'Datenaktualität, Über uns & Datenschutz',
  },
  'Son Veri Senkronizasyonu': { en: 'Latest Data Sync', de: 'Letzte Datensynchronisierung' },
  'Tam Detaylı Maç': { en: 'Full Detailed Matches', de: 'Vollständige Detailspiele' },
  '40 İstatistik + 2D Kadro': { en: '40 Stats + 2D Lineup', de: '40 Statistiken + 2D-Aufstellung' },
  'Sırada Bekleyen': { en: 'Queued Matches', de: 'Ausstehende Spiele' },
  'Skor & Fikstür Hazır': { en: 'Score & Fixture Ready', de: 'Ergebnis & Spielplan bereit' },
  'Skor & Fikstür Hazır (Detay Sırada)': {
    en: 'Score & Fixture Ready (Details Queued)',
    de: 'Ergebnis bereit (Details folgen)',
  },
  'Gerçek Kadro Kapsamı': { en: 'Real Squad Coverage', de: 'Reale Kaderabdeckung' },
  'Video Özeti (YouTube)': { en: 'Video Highlights (YouTube)', de: 'Video-Highlights (YouTube)' },
  'Gömülü Oynatıcı': { en: 'Embedded Player', de: 'Eingebetteter Player' },
  'Bronze Önbellek': { en: 'Bronze Cache', de: 'Bronze-Cache' },
  'Kalıcı Arşiv': { en: 'Permanent Archive', de: 'Dauerarchiv' },
  'Oynanmış Maçların Tam Detay İndirme İlerlemesi': {
    en: 'Full Match Detail Ingestion Progress',
    de: 'Fortschritt der vollständigen Spieldatenerfassung',
  },
  'Hafta Bazlı Veri Tamamlanma Matrisi (11. Hafta → 1. Hafta)': {
    en: 'Round-by-Round Data Completion Matrix (R11 → R1)',
    de: 'Datenvollständigkeit pro Spieltag (11. → 1. Spieltag)',
  },
  'Tam Detay': { en: 'Full Detail', de: 'Volldetails' },
  'Detay Sırada': { en: 'Queued', de: 'Ausstehend' },
  '18 Süper Lig Kulübü — Kadro & Maç Veri Kapsamı': {
    en: '18 Süper Lig Clubs — Squad & Match Data Coverage',
    de: '18 Süper-Lig-Vereine — Kader- & Spieldatenabdeckung',
  },
  'Kadro Durumu': { en: 'Squad Status', de: 'Kaderstatus' },
  'Kayıtlı Oyuncu': { en: 'Registered Players', de: 'Registrierte Spieler' },
  'Oynanan Maç': { en: 'Matches Played', de: 'Gespielte Spiele' },
  'Gerçek 2026/27 Kadrosu': { en: 'Real 2026/27 Squad', de: 'Realer Kader 2026/27' },
  'Bekleniyor': { en: 'Pending', de: 'Ausstehend' },
  'Hakkımızda & Veri Metodolojisi': { en: 'About & Data Methodology', de: 'Über uns & Datenmethodik' },
  'Bronze → Gold Veri Hattı:': { en: 'Bronze → Gold Data Pipeline:', de: 'Bronze → Gold Datenpipeline:' },
  'Sıfır Sunucu Mimarisi:': { en: 'Zero-Server Static Architecture:', de: 'Serverlose statische Architektur:' },
  'Gizlilik Politikası & Kullanım İlkeleri': { en: 'Privacy Policy & Terms', de: 'Datenschutz & Nutzungsrichtlinien' },
  'Çerezsiz ve Takipçisiz Yapı:': { en: 'Cookie-Free & Tracker-Free:', de: 'Ohne Cookies & Tracker:' },
  'Yerel İstemci Araması:': { en: 'Local Client-Side Search:', de: 'Lokale Client-Suche:' },
  'API Güvenliği & Telif:': { en: 'API Security & Copyright:', de: 'API-Sicherheit & Urheberrecht:' },
  ', Trendyol Süper Lig kulüplerini, futbolcu kadro değerlerini, anatomik sakatlık geçmişlerini ve maç içi istatistiklerini çapraz bağlantılı statik bir mimaride sunar.': {
    en: ' delivers Trendyol Süper Lig clubs, squad valuations, anatomical injury histories, and match analytics in a cross-linked static architecture.',
    de: ' präsentiert Vereine, Kaderwerte, anatomische Verletzungshistorien und Spielstatistiken der Trendyol Süper Lig in einer verknüpften statischen Architektur.',
  },
  'Maç skorları, puan durumu, 2D saha dizilişleri, kale hedef şut bölgeleri ve gol özetleri kota korumalı veri toplayıcı tarafından günlük olarak toplanır, ham JSON önbelleğinde (Bronze) saklanır ve doğrulama sonrası statik Gold JSON dosyalarına dönüştürülür.': {
    en: 'Match scores, standings, 2D lineups, goal target zones, and video highlights are gathered daily by a quota-guarded collector into Bronze storage and transformed into verified Gold JSON datasets.',
    de: 'Spielergebnisse, Tabellen, 2D-Aufstellungen, Schusszonen und Highlights werden täglich über einen kontingentgeschützten Sammler im Bronze-Archiv gespeichert und in verifizierte Gold-JSONs überführt.',
  },
  'Tüm sayfalar derleme anında statik HTML olarak üretilir (`output: \'export\'`). Çalışma anında harici veritabanına istek atılmaz; böylece yüksek hız ve sıfır gecikme sağlanır.': {
    en: 'All pages are pre-rendered as static HTML at build time (`output: \'export\'`). No runtime database queries are made, ensuring maximum speed and zero latency.',
    de: 'Alle Seiten werden beim Build als statisches HTML generiert (`output: \'export\'`). Zur Laufzeit erfolgen keine externen Datenbankabfragen für maximale Geschwindigkeit.',
  },
  'Bu portal ziyaretçilerden kişisel veri toplamaz, üçüncü taraf reklam çerezleri veya analitik izleyicileri kullanmaz.': {
    en: 'This portal collects no personal visitor data and uses no third-party advertising cookies or analytics trackers.',
    de: 'Dieses Portal erhebt keine personenbezogenen Daten und verwendet weder Werbe-Cookies noch Analyse-Tracker.',
  },
  'arama çubuğuna yazdığınız sorgular herhangi bir sunucuya gönderilmez; tamamen tarayıcınızın belleğindeki yerel veri üzerinde çalışır.': {
    en: 'queries typed into the search bar are never sent to any server; search runs strictly in your browser over local dataset memory.',
    de: 'Suchanfragen werden an keinen Server gesendet, sondern laufen vollständig lokal im Arbeitsspeicher Ihres Browsers.',
  },
  'Gömülü YouTube maç özetleri resmi yayıncı bağlantılarından iframe üzerinden sunulur. Veri erişim anahtarları yalnızca güvenli sunucu gizli anahtarları içinde saklanır ve ön yüze kesinlikle aktarılmaz.': {
    en: 'Embedded YouTube match highlights are served from official broadcaster links via iframe. Data API keys are stored solely in server secrets and never exposed to the frontend.',
    de: 'Eingebettete YouTube-Highlights werden über offizielle Senderlinks im iframe bereitgestellt. API-Schlüssel bleiben sicher auf dem Server und werden nie an das Frontend übertragen.',
  },

  // Search Modal
  'Global Oyuncu ve Kulüp Arama': { en: 'Global Player & Club Search', de: 'Globale Spieler- & Vereinssuche' },
  'Oyuncu, kulüp, teknik direktör veya maç ara (ör. Osimhen, Uğurcan, Şişli...)': {
    en: 'Search player, club, coach, or match...',
    de: 'Spieler, Verein, Trainer oder Spiel suchen...',
  },
  'Temizle': { en: 'Clear', de: 'Leeren' },
  'Kapat': { en: 'Close', de: 'Schließen' },
  'En Değerli Yıldızlar': { en: 'Top Valued Stars', de: 'Wertvollste Stars' },
  'Eşleşen Oyuncular': { en: 'Matching Players', de: 'Gefundene Spieler' },
  'Kulüpler': { en: 'Clubs', de: 'Vereine' },
  'Türkçe karakter duyarsız arama aktif (İ→i, Ş→s, Ğ→g, Ç→c)': {
    en: 'Diacritic-insensitive search active (İ→i, Ş→s, Ğ→g, Ç→c)',
    de: 'Diakritika-tolerante Suche aktiv (İ→i, Ş→s, Ğ→g, Ç→c)',
  },
  'Enter: İlk sonuca git · ESC: Kapat': {
    en: 'Enter: Go to first result · ESC: Close',
    de: 'Enter: Erstes Ergebnis · ESC: Schließen',
  },

  // Home Page
  'Trendyol Süper Lig · 2026/27 Sezonu': { en: 'Trendyol Süper Lig · 2026/27 Season', de: 'Trendyol Süper Lig · Saison 2026/27' },
  'Lig, Kadro Değerleri & Taktik Analiz Vitrini': {
    en: 'League, Squad Value & Tactical Analytics Hub',
    de: 'Liga-, Kaderwert- & Taktikanalyse-Portal',
  },
  'Toplam Lig Değeri': { en: 'Total League Value', de: 'Gesamtwert der Liga' },
  'İzlenen Oyuncu': { en: 'Tracked Players', de: 'Erfasste Spieler' },
  'Süper Lig Puan Durumu Özeti': { en: 'Süper Lig Standings Summary', de: 'Süper Lig Tabellen-Kurzübersicht' },
  'Tam Tablo & Trendler': { en: 'Full Table & Trends', de: 'Vollständige Tabelle & Trends' },
  'Takım': { en: 'Team', de: 'Verein' },
  'Form': { en: 'Form', de: 'Form' },
  'Puan': { en: 'Pts', de: 'Pkt' },
  'Haftanın Altın 11\'i (4-3-3)': { en: 'Team of the Week (4-3-3)', de: 'Elf der Woche (4-3-3)' },
  'Gol Krallığı': { en: 'Top Scorers', de: 'Torjägerliste' },
  'Asist Liderleri': { en: 'Assist Leaders', de: 'Vorlagengeber' },
  'Kaleci PSxG +/- Liderleri': { en: 'Goalkeeper PSxG +/- Leaders', de: 'Torhüter PSxG +/- Spitzenreiter' },
  'Gol': { en: 'Goals', de: 'Tore' },
  'Asist': { en: 'Assists', de: 'Vorlagen' },
  'Asist:': { en: 'Assist:', de: 'Vorlage:' },
  'Giren:': { en: 'Sub in:', de: 'Einwechslung:' },
  'Süper Lig\'in En Değerli 10 Futbolcusu (Transfermarkt Radarı)': {
    en: 'Top 10 Most Valuable Süper Lig Players (Transfermarkt Radar)',
    de: 'Die 10 wertvollsten Spieler der Süper Lig (Transfermarkt-Radar)',
  },
  'Sözleşme & Transfer Radarı': { en: 'Contract & Transfer Radar', de: 'Vertrags- & Transferradar' },
  'Oyuncu': { en: 'Player', de: 'Spieler' },
  'Kulüp': { en: 'Club', de: 'Verein' },
  'Pozisyon': { en: 'Position', de: 'Position' },
  'Yaş': { en: 'Age', de: 'Alter' },
  'Sakatlık Riski': { en: 'Injury Risk', de: 'Verletzungsrisiko' },
  'Reyting': { en: 'Rating', de: 'Bewertung' },
  'Zirve Değer': { en: 'Peak Value', de: 'Höchstwert' },
  'Güncel Değer': { en: 'Current Value', de: 'Aktueller Wert' },
  'Kulüp Taktik DNA & Kadro Değerleri': {
    en: 'Club Tactical DNA & Squad Valuations',
    de: 'Vereins-Taktik-DNA & Kaderwerte',
  },

  // Positions, Feet, Risk, Styles, Transfers
  'Kaleci': { en: 'Goalkeeper', de: 'Torwart' },
  'Defans': { en: 'Defender', de: 'Abwehr' },
  'Orta Saha': { en: 'Midfielder', de: 'Mittelfeld' },
  'Forvet': { en: 'Forward', de: 'Sturm' },
  'Sağ Kanat': { en: 'Right Winger', de: 'Rechtsaußen' },
  'Sol Kanat': { en: 'Left Winger', de: 'Linksaußen' },
  'On Numara': { en: 'Attacking Midfield', de: 'Offensives Mittelfeld' },
  'Merkez Orta Saha': { en: 'Central Midfield', de: 'Zentrales Mittelfeld' },
  'Ön Libero': { en: 'Defensive Midfield', de: 'Defensives Mittelfeld' },
  'Santrafor': { en: 'Centre-Forward', de: 'Mittelstürmer' },
  'İkinci Forvet': { en: 'Second Striker', de: 'Hängende Spitze' },
  'Stoper': { en: 'Centre-Back', de: 'Innenverteidiger' },
  'Sol Bek': { en: 'Left-Back', de: 'Linker Verteidiger' },
  'Sağ Bek': { en: 'Right-Back', de: 'Rechter Verteidiger' },
  'Sol Orta Saha': { en: 'Left Midfield', de: 'Linkes Mittelfeld' },
  'Sağ Orta Saha': { en: 'Right Midfield', de: 'Rechtes Mittelfeld' },
  'Mevki': { en: 'Pos', de: 'Pos' },
  'Uyruk': { en: 'Nationality', de: 'Nationalität' },
  'Ayak': { en: 'Foot', de: 'Fuß' },
  'Sağ': { en: 'Right', de: 'Rechts' },
  'Sol': { en: 'Left', de: 'Links' },
  'Çift': { en: 'Both', de: 'Beidfüßig' },
  'Sağ Ayak': { en: 'Right Foot', de: 'Rechtsfuß' },
  'Sol Ayak': { en: 'Left Foot', de: 'Linksfuß' },
  'Düşük': { en: 'Low', de: 'Gering' },
  'Orta': { en: 'Medium', de: 'Mittel' },
  'Yüksek': { en: 'High', de: 'Hoch' },
  'Kritik': { en: 'Critical', de: 'Kritisch' },
  'Dikine Baskı': { en: 'Vertical Press', de: 'Vertikales Pressing' },
  'Uzun Top / Geçiş': { en: 'Direct / Transition', de: 'Langball / Umschaltspiel' },
  'Kısır Pas': { en: 'Compact Possession', de: 'Kompaktes Passspiel' },
  'Bonservis': { en: 'Transfer Fee', de: 'Ablöse' },
  'Kiralık': { en: 'Loan', de: 'Leihe' },
  'Bedelsiz': { en: 'Free Transfer', de: 'Ablösefrei' },
  'Altyapı': { en: 'Youth Academy', de: 'Jugend' },

  // Standings & Club Detail
  'Süper Lig Puan Durumu & Kulüp Metrikleri': {
    en: 'Süper Lig Standings & Club Metrics',
    de: 'Süper Lig Tabelle & Vereinsmetriken',
  },
  'Genel': { en: 'Overall', de: 'Gesamt' },
  'İç Saha': { en: 'Home', de: 'Heim' },
  'Dış Saha': { en: 'Away', de: 'Auswärts' },
  'Son 5 Maç': { en: 'Last 5 Matches', de: 'Letzte 5 Spiele' },
  'Oyun Stili': { en: 'Play Style', de: 'Spielstil' },
  'Gol - xG': { en: 'Goals - xG', de: 'Tore - xG' },
  'Kadro Değeri': { en: 'Squad Value', de: 'Kaderwert' },
  '2023–2026 Çok Sezonlu Gelişim Trendleri': {
    en: '2023–2026 Multi-Season Progression Trends',
    de: '2023–2026 Mehrjahres-Entwicklungstrends',
  },
  'Maç Başı Puan (PPG) & Sıralama Karşılaştırması': {
    en: 'Points Per Game (PPG) & Rank Comparison',
    de: 'Punkte pro Spiel (PPG) & Tabellenvergleich',
  },
  'Sezonlara Göre Maç Başı Puan (PPG) Eğrisi': {
    en: 'Points Per Game (PPG) Trend by Season',
    de: 'PPG-Verlauf nach Saison',
  },
  'En fazla 5 kulüp seçebilirsiniz': { en: 'You can select up to 5 clubs', de: 'Maximal 5 Vereine auswählbar' },
  '2026 PPG': { en: '2026 PPG', de: '2026 PPG' },
  'Yaş Ortalaması': { en: 'Average Age', de: 'Durchschnittsalter' },
  'Gol - xG Sapması': { en: 'Goals - xG Delta', de: 'Tore - xG Differenz' },
  '3. Bölge Pas Yoğ.': { en: 'Final 3rd Pass Int.', de: 'Letztes-Drittel-Passint.' },
  'Hücum xG': { en: 'Attack xG', de: 'Offensiv-xG' },
  'Savunma xGA': { en: 'Defense xGA', de: 'Defensiv-xGA' },
  'Ort. Topla Oynama': { en: 'Avg Possession', de: 'Ø Ballbesitz' },
  'Baskı (PPDA)': { en: 'Pressing (PPDA)', de: 'Pressing (PPDA)' },
  'Teknik Direktör:': { en: 'Head Coach:', de: 'Cheftrainer:' },
  'Güncel Kadro & Sözleşme / Sakatlık Matrisi': {
    en: 'Current Squad & Contract / Injury Matrix',
    de: 'Aktueller Kader & Vertrags- / Verletzungsmatrix',
  },
  'Oyuncu künyesi için isme tıklayın': {
    en: 'Click player name for full profile',
    de: 'Für Spielerprofil auf Namen klicken',
  },
  'Kulüp Fikstürü & Analiz Edilen Maçlar': {
    en: 'Club Fixtures & Analyzed Matches',
    de: 'Vereins-Spielplan & Analysierte Spiele',
  },
  'Tüm Maç Merkezi': { en: 'Full Match Center', de: 'Zum Spielzentrum' },
  'Sözleşme Bitiş': { en: 'Contract Expiry', de: 'Vertragsende' },
  'Sözleşme Bitişi': { en: 'Contract Expiry', de: 'Vertragsende' },
  'Sözleşmesi <1 Yıl': { en: 'Contract <1 Yr', de: 'Vertrag <1 J.' },
  '<1 Yıl': { en: '<1 Yr', de: '<1 J.' },
  'Sırala:': { en: 'Sort:', de: 'Sortieren:' },
  'Değer': { en: 'Value', de: 'Wert' },
  'G / A': { en: 'G / A', de: 'T / V' },
  'Tümü': { en: 'All', de: 'Alle' },

  // Player Profile & Skeleton Map
  '2026 Süper Lig': { en: '2026 Süper Lig', de: '2026 Süper Lig' },
  '2026 Süper Lig Per-90 Performans Halkaları': {
    en: '2026 Süper Lig Per-90 Performance Rings',
    de: '2026 Süper Lig Per-90-Leistungsringe',
  },
  'Kaleci Performans Halkaları & PSxG +/- Analizi': {
    en: 'Goalkeeper Performance Rings & PSxG +/- Analysis',
    de: 'Torhüter-Leistungsringe & PSxG +/- Analyse',
  },
  '90 Dk Başına Gol': { en: 'Goals per 90', de: 'Tore pro 90 Min.' },
  '90 Dk Başına Asist': { en: 'Assists per 90', de: 'Vorlagen pro 90 Min.' },
  'Pas İsabeti': { en: 'Pass Accuracy', de: 'Passquote' },
  'Şans Yaratma': { en: 'Chance Creation', de: 'Chancenkreierung' },
  'Kurtarış Yüzdesi': { en: 'Save Percentage', de: 'Fangquote' },
  'Gol Yemeden Maç': { en: 'Clean Sheets', de: 'Zu-Null-Spiele' },
  'Önlenen Gol': { en: 'Goals Prevented', de: 'Verhinderte Tore' },
  '10 üzerinden': { en: 'out of 10', de: 'von 10' },
  'Etkileşimli İskelet Sakatlık Haritası': {
    en: 'Interactive Anatomical Injury Map',
    de: 'Interaktive Verletzungskarte',
  },
  'Anatomik Bölgeler (Dokunarak Eşleştirin)': {
    en: 'Anatomical Zones (Tap to Inspect)',
    de: 'Körperregionen (Zum Prüfen antippen)',
  },
  'Döndür': { en: 'Rotate', de: 'Drehen' },
  'Ön Görünüm': { en: 'Front View', de: 'Vorderansicht' },
  'Arka Görünüm': { en: 'Back View', de: 'Rückansicht' },
  'Toplam Kayıt:': { en: 'Total Records:', de: 'Einträge gesamt:' },
  'Uzak Kalınan:': { en: 'Days Missed:', de: 'Ausfalltage:' },
  'Kaçırılan Maç:': { en: 'Games Missed:', de: 'Verpasste Spiele:' },
  '0 Sakatlık': { en: '0 Injuries', de: '0 Verletzungen' },
  '1 Sakatlık': { en: '1 Injury', de: '1 Verletzung' },
  '2 Sakatlık': { en: '2 Injuries', de: '2 Verletzungen' },
  '3+ (Kronik)': { en: '3+ (Chronic)', de: '3+ (Chronisch)' },
  'Tarih Aralığı': { en: 'Date Range', de: 'Zeitraum' },
  'Sakatlık Nedeni': { en: 'Injury Reason', de: 'Verletzungsgrund' },
  'Gün': { en: 'Days', de: 'Tage' },
  'Bu anatomik bölgede kaydedilmiş resmi bir sakatlık bulunmamaktadır.': {
    en: 'No official injuries recorded in this anatomical region.',
    de: 'Für diese Körperregion sind keine Verletzungen erfasst.',
  },
  'Hastalık & Kondisyon Geçmişi (Sistemik Kayıtlar)': {
    en: 'Illness & Fitness History (Systemic Records)',
    de: 'Krankheits- & Fitnesshistorie (Systemisch)',
  },
  'İskelet haritasından bağımsızdır': {
    en: 'Independent from anatomical map',
    de: 'Unabhängig von der Anatomiekarte',
  },
  'Kayıtlı hastalık, ateş veya kondisyon/dinlenme eksikliği bulunmamaktadır.': {
    en: 'No recorded illness, fever, or fitness absences.',
    de: 'Keine Krankheits-, Fieber- oder Fitnessausfälle verzeichnet.',
  },
  'Baş / Yüz': { en: 'Head / Face', de: 'Kopf / Gesicht' },
  'Omuz': { en: 'Shoulder', de: 'Schulter' },
  'Göğüs / Kaburga': { en: 'Chest / Ribs', de: 'Brust / Rippen' },
  'Sırt / Bel': { en: 'Back / Spine', de: 'Rücken / Lenden' },
  'Kol / El Bileği': { en: 'Arm / Wrist', de: 'Arm / Handgelenk' },
  'Kasık': { en: 'Groin', de: 'Leiste' },
  'Ön Üst Adale': { en: 'Quadriceps', de: 'Oberschenkel vorn' },
  'Arka Adale (Hamstring)': { en: 'Hamstring', de: 'Hinterer Oberschenkel' },
  'Diz': { en: 'Knee', de: 'Knie' },
  'Baldır': { en: 'Calf', de: 'Wade' },
  'Ayak Bileği / Ayak': { en: 'Ankle / Foot', de: 'Knöchel / Fuß' },
  'Diğer / Genel Kas': { en: 'Other / General Muscle', de: 'Sonstige / Muskel' },
  'Transfermarkt Piyasa Değeri Eğrisi': {
    en: 'Transfermarkt Market Value Curve',
    de: 'Transfermarkt-Marktwertkurve',
  },
  'Seçili Tarih Değeri': { en: 'Value at Selected Date', de: 'Wert zum gewählten Datum' },
  'Bonservis & Transfer Geçmişi': { en: 'Transfer History', de: 'Transferhistorie' },
  'Sezon': { en: 'Season', de: 'Saison' },
  'Tarih': { en: 'Date', de: 'Datum' },
  'Ayrıldığı': { en: 'Left', de: 'Abgebend' },
  'Katıldığı': { en: 'Joined', de: 'Aufnehmend' },
  'Piyasa Değeri': { en: 'Market Value', de: 'Marktwert' },
  'Bedel': { en: 'Fee', de: 'Ablöse' },
  'Kulüp & Turnuva Kariyer Özeti': { en: 'Club & Competition Career Summary', de: 'Vereins- & Wettbewerbsbilanz' },
  'Turnuva': { en: 'Competition', de: 'Wettbewerb' },
  'Dönem': { en: 'Period', de: 'Zeitraum' },
  'Dakika': { en: 'Minutes', de: 'Minuten' },
  'Ort. Reyting': { en: 'Avg Rating', de: 'Ø Bewertung' },
  'Aktif Transfer Söylentileri': { en: 'Active Transfer Rumours', de: 'Aktive Transfergerüchte' },
  'Kulüp altyapısı / istikrarlı kadro oyuncusu; yakın dönem bonservis hareketi yok.': {
    en: 'Academy graduate / established squad player; no recent transfer fee movement.',
    de: 'Vereinseigenes Talent / Stammspieler; keine aktuellen Ablösebewegungen.',
  },
  'Şu anda aktif transfer söylentisi bulunmamaktadır.': {
    en: 'No active transfer rumours at the moment.',
    de: 'Derzeit keine aktiven Transfergerüchte.',
  },
  'Bu Avrupa / partner kulübü için Süper Lig transfer ve söylenti veritabanında bağlantılı kayıtlar mevcuttur.': {
    en: 'Linked records exist in the Süper Lig transfer and rumour database for this partner club.',
    de: 'Für diesen Partnerverein liegen verknüpfte Transfer- und Gerüchtedaten in der Süper-Lig-Datenbank vor.',
  },

  // Match Center & Match Detail
  'Trendyol Süper Lig Maç Merkezi': { en: 'Trendyol Süper Lig Match Center', de: 'Trendyol Süper Lig Spielzentrum' },
  'Analiz Edilen Maçlar, xG & Poisson Doğrulamaları': {
    en: 'Analyzed Matches, xG & Poisson Validations',
    de: 'Analysierte Spiele, xG & Poisson-Validierung',
  },
  'İlk Yarı:': { en: 'Half-Time:', de: 'Halbzeit:' },
  'Poisson vs. API Maç Önü Tahmini': { en: 'Poisson vs. API Prematch Forecast', de: 'Poisson vs. API Spielprognose' },
  'SiperLig Poisson Modeli': { en: 'SiperLig Poisson Model', de: 'SiperLig Poisson-Modell' },
  'X (Beraberlik)': { en: 'X (Draw)', de: 'X (Unentschieden)' },
  'Beraberlik': { en: 'Draw', de: 'Unentschieden' },
  'Beklenen xG': { en: 'Expected xG', de: 'Erwartete xG' },
  'En Olası Skor': { en: 'Most Likely Score', de: 'Wahrscheinlichstes Ergebnis' },
  'Doğru': { en: 'Correct', de: 'Treffer' },
  'Sürpriz': { en: 'Upset', de: 'Überraschung' },
  'YouTube Özeti Mevcut': { en: 'YouTube Highlights Available', de: 'YouTube-Highlights verfügbar' },
  '2D Gerçek Diziliş Sahası & Maç Reytingleri': {
    en: '2D Real Formations Pitch & Match Ratings',
    de: '2D-Aufstellung & Spielerbewertungen',
  },
  'Sarı Kart': { en: 'Yellow Card', de: 'Gelbe Karte' },
  'Kırmızı Kart': { en: 'Red Card', de: 'Rote Karte' },
  '2. Sarıdan Kırmızı Kart': { en: 'Second Yellow → Red Card', de: 'Gelb-Rote Karte' },
  '40 Takım İstatistiği Kıyaslaması': { en: 'Team Statistics Comparison', de: 'Teamstatistik-Vergleich' },
  'Genel & Topla Oynama': { en: 'Overview & Possession', de: 'Allgemein & Ballbesitz' },
  'Hücum & xG': { en: 'Attacking & xG', de: 'Angriff & xG' },
  'Pas & Kurulum': { en: 'Passing & Build-up', de: 'Passspiel & Aufbau' },
  'Savunma & İkili Mücadele': { en: 'Defense & Duels', de: 'Abwehr & Zweikämpfe' },
  'Disiplin & Duran Top': { en: 'Discipline & Set Pieces', de: 'Disziplin & Standards' },
  'Topla Oynama (%)': { en: 'Possession (%)', de: 'Ballbesitz (%)' },
  'Gol Beklentisi (xG)': { en: 'Expected Goals (xG)', de: 'Expected Goals (xG)' },
  'Asist Beklentisi (xA)': { en: 'Expected Assists (xA)', de: 'Expected Assists (xA)' },
  'Net Gol Pozisyonu': { en: 'Big Chances Created', de: 'Großchancen' },
  'Toplam Hücum': { en: 'Total Attacks', de: 'Angriffe gesamt' },
  'İsabetli Şut': { en: 'Shots on Target', de: 'Schüsse aufs Tor' },
  'İsabetsiz Şut': { en: 'Shots off Target', de: 'Schüsse neben das Tor' },
  'Engellenen Şut': { en: 'Blocked Shots', de: 'Geblockte Schüsse' },
  'Ceza Sahası İçi Şut': { en: 'Shots Inside Box', de: 'Schüsse im Strafraum' },
  'Ceza Sahası Dışı Şut': { en: 'Shots Outside Box', de: 'Schüsse außerhalb Strafraum' },
  'Şut İsabet Oranı (%)': { en: 'Shot Accuracy (%)', de: 'Schussgenauigkeit (%)' },
  'Toplam Pas': { en: 'Total Passes', de: 'Pässe gesamt' },
  'İsabetli Pas': { en: 'Accurate Passes', de: 'Genaue Pässe' },
  'Hatalı Pas': { en: 'Failed Passes', de: 'Fehlpässe' },
  '3. Bölgeye Pas': { en: 'Passes into Final Third', de: 'Pässe ins letzte Drittel' },
  'Kilit Pas': { en: 'Key Passes', de: 'Schlüsselpässe' },
  'Kendi Yarı Sahasında Pas': { en: 'Passes in Own Half', de: 'Pässe in eigener Hälfte' },
  'Rakip Yarı Sahada Pas': { en: 'Passes in Opp. Half', de: 'Pässe in gegn. Hälfte' },
  'Geri Pas': { en: 'Backward Passes', de: 'Rückpässe' },
  'Uzun Pas': { en: 'Long Passes', de: 'Lange Pässe' },
  'İsabetli Uzun Pas': { en: 'Accurate Long Balls', de: 'Genaue lange Bälle' },
  'Orta Denemesi': { en: 'Crosses', de: 'Flanken' },
  'İsabetli Orta': { en: 'Accurate Crosses', de: 'Genaue Flanken' },
  'Çalım Denemesi': { en: 'Dribbles Attempted', de: 'Dribblings gesamt' },
  'Başarılı Çalım': { en: 'Successful Dribbles', de: 'Erfolgreiche Dribblings' },
  'Hava Topu Mücadelesi': { en: 'Aerial Duels', de: 'Kopfballduelle' },
  'Kazanılan Hava Topu': { en: 'Aerial Duels Won', de: 'Gewonnene Kopfballduelle' },
  'Top Çalma (Tackle)': { en: 'Tackles', de: 'Tacklings' },
  'Başarılı Top Çalma': { en: 'Tackles Won', de: 'Erfolgreiche Tacklings' },
  'Pas Arası (Interception)': { en: 'Interceptions', de: 'Abgefangene Pässe' },
  'Uzaklaştırma': { en: 'Clearances', de: 'Befreiungsschläge' },
  'Kaleci Kurtarışı': { en: 'Goalkeeper Saves', de: 'Torwartparaden' },
  'Köşe Vuruşu': { en: 'Corners', de: 'Ecken' },
  'Serbest Vuruş': { en: 'Free Kicks', de: 'Freistöße' },
  'Taç Atışı': { en: 'Throw-Ins', de: 'Einwürfe' },
  'Kale Vuruşu': { en: 'Goal Kicks', de: 'Abstöße' },
  'Ofsayt': { en: 'Offsides', de: 'Abseits' },
  'Yapılan Faul': { en: 'Fouls Committed', de: 'Begangene Fouls' },
  'Sarı Kart Sayısı': { en: 'Yellow Cards', de: 'Gelbe Karten' },
  'Kırmızı Kart Sayısı': { en: 'Red Cards', de: 'Rote Karten' },

  // Match Events & Highlight Player
  'Dakika Bazlı Maç Olayları': { en: 'Match Timeline Events', de: 'Spielereignisse nach Minute' },
  'GOL': { en: 'GOAL', de: 'TOR' },
  'SARI KART': { en: 'YELLOW CARD', de: 'GELBE KARTE' },
  'KIRMIZI KART': { en: 'RED CARD', de: 'ROTE KARTE' },
  '2. SARI → KIRMIZI': { en: '2ND YELLOW → RED', de: 'GELB-ROT' },
  'DEĞİŞİKLİK': { en: 'SUB', de: 'WECHSEL' },
  'Akan Oyun Golü': { en: 'Open Play Goal', de: 'Tor aus dem Spiel' },
  'Penaltı Golü': { en: 'Penalty Goal', de: 'Elfmetertor' },
  'Kendi Kalesine Gol': { en: 'Own Goal', de: 'Eigentor' },
  'Maçın Golleri & Video Özeti': { en: 'Match Goals & Video Highlights', de: 'Tore & Video-Highlights' },
  'YouTube\'da İzle': { en: 'Watch on YouTube', de: 'Auf YouTube ansehen' },
  'TR Erişim Doğrulaması': { en: 'TR Access Check', de: 'TR-Zugriffsprüfung' },
  'Ana Maç Özeti': { en: 'Full Match Highlights', de: 'Spiel-Highlights' },
  'Maç Özeti': { en: 'Match Highlights', de: 'Spiel-Highlights' },
  'Gol Klibi': { en: 'Goal Clip', de: 'Tor-Clip' },
  'Türkiye\'de açık gömülü özet klibi bulunamadı': {
    en: 'No region-unblocked embedded highlight clip found',
    de: 'Kein frei zugänglicher eingebetteter Highlight-Clip gefunden',
  },
  'Yayıncı kuruluş coğrafi kısıtı veya arşiv gecikmesi nedeniyle YouTube üzerinden resmi özeti doğrudan arayabilirsiniz.': {
    en: 'Due to broadcaster geo-restrictions or archive delay, you can search for the official highlights directly on YouTube.',
    de: 'Aufgrund regionaler Sende-Beschränkungen können Sie die offiziellen Highlights direkt auf YouTube suchen.',
  },
  'YouTube\'da Resmi Özeti Ara': { en: 'Search Official Highlights on YouTube', de: 'Offizielle Highlights auf YouTube suchen' },

  // Shot Target Matrix & BoxScore & Live Probabilities
  'Kale Şut Köşe Haritası (6 Kale Bölgesi + Direk Dışı)': {
    en: 'Goal Target Shot Map (6 Goal Zones + Off Target)',
    de: 'Tor-Schusszonen-Karte (6 Zielzonen + Daneben)',
  },
  'Üst Direk Üstü (Close High)': { en: 'Over Crossbar (High)', de: 'Über die Latte' },
  'Üst Direk Üstü': { en: 'Over Crossbar', de: 'Über die Latte' },
  'Sol Dış': { en: 'Wide Left', de: 'Links vorbei' },
  'Sağ Dış': { en: 'Wide Right', de: 'Rechts vorbei' },
  'Üst Sol': { en: 'Top Left', de: 'Oben Links' },
  'Üst Orta': { en: 'Top Center', de: 'Oben Mitte' },
  'Üst Sağ': { en: 'Top Right', de: 'Oben Rechts' },
  'Alt Sol': { en: 'Bottom Left', de: 'Unten Links' },
  'Alt Orta': { en: 'Bottom Center', de: 'Unten Mitte' },
  'Alt Sağ': { en: 'Bottom Right', de: 'Unten Rechts' },
  'Tüm Şut Olayları': { en: 'All Shot Events', de: 'Alle Schüsse' },
  'Her İki Takım': { en: 'Both Teams', de: 'Beide Teams' },
  'İsabetli': { en: 'On Target', de: 'Aufs Tor' },
  'KURTARIŞ': { en: 'SAVED', de: 'GEHALTEN' },
  'Oyuncu Maç Reytingleri & BoxScore': { en: 'Player Match Ratings & BoxScore', de: 'Spielerbewertungen & BoxScore' },
  'Dakika Bazlı Canlı Kazanma Olasılığı Eğrisi': {
    en: 'Live Win Probability Timeline Curve',
    de: 'Live-Siegwahrscheinlichkeitskurve',
  },
  'Şut': { en: 'Shots', de: 'Schüsse' },
  'K.Pas': { en: 'Key P.', de: 'Schl.P.' },
  'Pas %': { en: 'Pass %', de: 'Pass %' },
  'Hafta': { en: 'Round', de: 'Spieltag' },
  'Skor': { en: 'Score', de: 'Ergebnis' },
  'Maç': { en: 'Match', de: 'Spiel' },

  // Market & Predictions Page
  'Transfer İstihbaratı & Poisson Tahmin Karnesi': {
    en: 'Transfer Intelligence & Poisson Forecast Scorecard',
    de: 'Transfer-Analyse & Poisson-Prognosebilanz',
  },
  'Sözleşmesi Biten Yıldızlar, Söylenti Radarı & Model Doğruluğu': {
    en: 'Expiring Contracts, Rumour Radar & Model Accuracy',
    de: 'Auslaufende Verträge, Gerüchte-Radar & Modellgenauigkeit',
  },
  'Sözleşmesi 1 Yıldan Az Kalan Oyuncular': {
    en: 'Players With Less Than 1 Year Remaining',
    de: 'Spieler mit weniger als 1 Jahr Restvertrag',
  },
  'Bosman / Serbest Kalma Radarı': { en: 'Bosman / Free Agent Radar', de: 'Bosman- / Ablösefrei-Radar' },
  'Transfer İhtimali Yüksek Yıldızlar': { en: 'High-Probability Transfer Targets', de: 'Wahrscheinliche Transferziele' },
  'Radara Git →': { en: 'Go to Radar →', de: 'Zum Radar →' },
  'Poisson Modeli Süper Lig Doğruluk Karnesi': {
    en: 'Poisson Model Süper Lig Accuracy Scorecard',
    de: 'Poisson-Modell Süper-Lig-Trefferbilanz',
  },
  'Model Performans Denetimi': { en: 'Model Performance Audit', de: 'Modell-Leistungsprüfung' },
  'Poisson İsabeti': { en: 'Poisson Accuracy', de: 'Poisson-Genauigkeit' },
  'Poisson Doğruluk': { en: 'Poisson Hit Rate', de: 'Poisson-Trefferquote' },
  'API Konsensüs': { en: 'API Consensus', de: 'API-Konsens' },
  'Poisson Brier Skoru': { en: 'Poisson Brier Score', de: 'Poisson Brier-Score' },
  'API Brier Skoru': { en: 'API Brier Score', de: 'API Brier-Score' },
  'Poisson (1 / X / 2)': { en: 'Poisson (1 / X / 2)', de: 'Poisson (1 / X / 2)' },
  'API (1 / X / 2)': { en: 'API (1 / X / 2)', de: 'API (1 / X / 2)' },
  'Poisson Durumu': { en: 'Poisson Status', de: 'Poisson-Status' },
  'Tümünü İncele →': { en: 'Inspect All →', de: 'Alle ansehen →' },

  // Split JSX TextNode fragments
  'Lig #': { en: 'League #', de: 'Liga #' },
  'Söylenti': { en: 'Rumours', de: 'Gerüchte' },
  'Sonuç:': { en: 'Outcome:', de: 'Ergebnis:' },
  'Beklenen Gol:': { en: 'Expected Goals:', de: 'Erwartete Tore:' },
  'En Olası Skor:': { en: 'Most Likely Score:', de: 'Wahrscheinlichstes Ergebnis:' },
  '2.5 Üst: %': { en: 'Over 2.5: %', de: 'Über 2,5: %' },
  'Sapma': { en: 'Missed', de: 'Abweichung' },
  '. Hafta İstihbaratı': { en: ' · Round Intelligence', de: '. Spieltag Analyse' },
  '. Hafta Maç Skorları (Detay için skora tıklayın)': {
    en: ' · Match Scores (Click score for analytics)',
    de: '. Spieltag Ergebnisse (Für Details Ergebnis anklicken)',
  },
  'Sakatlık Riski:': { en: 'Injury Risk:', de: 'Verletzungsrisiko:' },
  'ay kaldı': { en: 'months left', de: 'Monate übrig' },
  'ay kaldı · Kritik': { en: 'months left · Critical', de: 'Monate übrig · Kritisch' },
  'Kadrosuna Dön →': { en: 'Squad →', de: 'Kader →' },
  'Trendyol Süper Lig (': { en: 'Trendyol Süper Lig (Round ', de: 'Trendyol Süper Lig (Stand ' },
  '. Hafta itibarıyla) verilerinin son güncellenme zamanı ve hafta bazlı tamamlanma durumu.': {
    en: ') latest data sync timestamp and round-by-round completion status.',
    de: '. Spieltag) letzte Datenaktualisierung und Spieltags-Status.',
  },
  'Bölge filtresini temizle (': { en: 'Clear zone filter (', de: 'Zonenfilter zurücksetzen (' },
  'Anatomik Sakatlık Yoğunluğu': { en: 'Anatomical Injury Density', de: 'Anatomische Verletzungsdichte' },
  'Bölgesi Kayıtları': { en: 'Zone Records', de: 'Zonen-Einträge' },
  'için eşleşen oyuncu, kulüp veya maç bulunamadı.': {
    en: 'matched no players, clubs, or matches.',
    de: 'lieferte keine passenden Spieler, Vereine oder Spiele.',
  },
  '3. Bölge: %': { en: 'Final 3rd: %', de: 'Letztes Drittel: %' },
  'Kuruluş:': { en: 'Founded:', de: 'Gegründet:' },
  'Boy:': { en: 'Height:', de: 'Größe:' },
  'Ayak:': { en: 'Foot:', de: 'Fuß:' },
  'Yan Mevki:': { en: 'Secondary Pos:', de: 'Nebenposition:' },
  'Zirve:': { en: 'Peak:', de: 'Höchstwert:' },
  'Zirve': { en: 'Peak', de: 'Höchstwert' },
  'Kariyer Değer Gelişimi': { en: 'Career Market Value Progression', de: 'Marktwertentwicklung' },
  'Maç ·': { en: 'Matches ·', de: 'Spiele ·' },
  'Hibrit Next.js + Turso Canlı Katman': {
    en: 'Hybrid Next.js + Turso Live Layer',
    de: 'Hybrides Next.js + Turso Live-Layer',
  },
  'Tam Detay (API 2D Kadro Yok)': {
    en: 'Full Stats (No API 2D Lineup)',
    de: 'Vollständig (Ohne API-Aufstellung)',
  },
  'Canlı & Sıradaki Maçlar (15 Dk Otomatik Takip)': {
    en: 'Live & Upcoming Matches (15m Auto Sync)',
    de: 'Live & Kommende Spiele (15 Min. Sync)',
  },
  'Canlı & Yaklaşan Fikstür (15 Dk Otomatik Skor Takibi)': {
    en: 'Live & Upcoming Fixtures (15m Auto Score Sync)',
    de: 'Live- & Kommender Spielplan (15 Min. Auto-Sync)',
  },
  'Programda': { en: 'Scheduled', de: 'Angesetzt' },
  'MS · Yeni Bitti': { en: 'FT · Just Finished', de: 'Ende · Gerade beendet' },
  "Sezonun Altın 11'i (4-3-3)": {
    en: 'Team of the Season (4-3-3)',
    de: 'Elf der Saison (4-3-3)',
  },
  'Avrupa / Uluslararası': { en: 'Europe / International', de: 'Europa / International' },
  'Ulusal Ligler': { en: 'National Leagues', de: 'Nationale Ligen' },
  'Ulusal Kupalar': { en: 'National Cups', de: 'Nationale Pokale' },
  'Filtrelenen Toplam': { en: 'Filtered Total', de: 'Gefilterte Summe' },
  'Lig': { en: 'League', de: 'Liga' },
  'Kupa': { en: 'Cup', de: 'Pokal' },
  'Ligler': { en: 'Leagues', de: 'Ligen' },
  'Avrupa': { en: 'Europe', de: 'Europa' },
  'Futbol İstatistik & Analiz': { en: 'Football Stats & Analytics', de: 'Fußballstatistik & Analyse' },
  'Detaylı Analiz': { en: 'Detailed Stats', de: 'Detailanalyse' },
  'Sıradaki Maçlar': { en: 'Upcoming Fixtures', de: 'Kommende Spiele' },
  'Yaklaşan Maçlar': { en: 'Upcoming Matches', de: 'Nächste Spiele' },
  'Son Maç Sonuçları & Özetler': { en: 'Recent Results & Highlights', de: 'Letzte Ergebnisse & Highlights' },
  'Süper Lig Ana Sayfasına Dön →': { en: 'Back to Süper Lig Home →', de: 'Zurück zur Süper Lig Startseite →' },
  'Özet': { en: 'Highlights', de: 'Highlights' },
  'Yağmurlu': { en: 'Rain', de: 'Regen' },
  'Hafif Yağmurlu': { en: 'Light Rain', de: 'Leichter Regen' },
  'Sağanak Yağışlı': { en: 'Heavy Rain', de: 'Starkregen' },
  'Çisenti': { en: 'Drizzle', de: 'Nieselregen' },
  'Fırtınalı': { en: 'Thunderstorm', de: 'Gewitter' },
  'Açık': { en: 'Clear', de: 'Klar' },
  'Güneşli': { en: 'Sunny', de: 'Sonnig' },
  'Açık (Gece)': { en: 'Clear (Night)', de: 'Klar (Nacht)' },
  'Bulutlu': { en: 'Cloudy', de: 'Bewölkt' },
  'Kapalı': { en: 'Overcast', de: 'Bedeckt' },
  'Parçalı Bulutlu': { en: 'Partly Cloudy', de: 'Teilweise bewölkt' },
  'Parçalı Bulutlu (Gece)': { en: 'Partly Cloudy (Night)', de: 'Teilweise bewölkt (Nacht)' },
  'Rüzgarlı': { en: 'Windy', de: 'Windig' },
  'Sisli': { en: 'Foggy', de: 'Neblig' },
  'Puslu': { en: 'Misty', de: 'Diesig' },
  'Karlı': { en: 'Snow', de: 'Schnee' },
  'Karla Karışık Yağmur': { en: 'Sleet', de: 'Schneeregen' },

  // Nationalities (TR -> EN / DE)
  'ABD': { en: 'United States', de: 'USA' },
  'Almanya': { en: 'Germany', de: 'Deutschland' },
  'Angola': { en: 'Angola', de: 'Angola' },
  'Arjantin': { en: 'Argentina', de: 'Argentinien' },
  'Arnavutluk': { en: 'Albania', de: 'Albanien' },
  'Avustralya': { en: 'Australia', de: 'Australien' },
  'Avusturya': { en: 'Austria', de: 'Österreich' },
  'Azerbaycan': { en: 'Azerbaijan', de: 'Aserbaidschan' },
  'Belçika': { en: 'Belgium', de: 'Belgien' },
  'Benin': { en: 'Benin', de: 'Benin' },
  'Birleşik Arap Emirlikleri': { en: 'United Arab Emirates', de: 'Vereinigte Arabische Emirate' },
  'Bosna-Hersek': { en: 'Bosnia-Herzegovina', de: 'Bosnien-Herzegowina' },
  'Brezilya': { en: 'Brazil', de: 'Brasilien' },
  'Bulgaristan': { en: 'Bulgaria', de: 'Bulgarien' },
  'Burkina Faso': { en: 'Burkina Faso', de: 'Burkina Faso' },
  'Cezayir': { en: 'Algeria', de: 'Algerien' },
  'Danimarka': { en: 'Denmark', de: 'Dänemark' },
  'Ekvador': { en: 'Ecuador', de: 'Ecuador' },
  'Ermenistan': { en: 'Armenia', de: 'Armenien' },
  'Fas': { en: 'Morocco', de: 'Marokko' },
  'Fildişi Sahili': { en: 'Ivory Coast', de: 'Elfenbeinküste' },
  'Finlandiya': { en: 'Finland', de: 'Finnland' },
  'Fransa': { en: 'France', de: 'Frankreich' },
  'Gabon': { en: 'Gabon', de: 'Gabun' },
  'Galler': { en: 'Wales', de: 'Wales' },
  'Gambiya': { en: 'The Gambia', de: 'Gambia' },
  'Gana': { en: 'Ghana', de: 'Ghana' },
  'Gine': { en: 'Guinea', de: 'Guinea' },
  'Gine-Bissau': { en: 'Guinea-Bissau', de: 'Guinea-Bissau' },
  'Güney Kore': { en: 'South Korea', de: 'Südkorea' },
  'Gürcistan': { en: 'Georgia', de: 'Georgien' },
  'Hırvatistan': { en: 'Croatia', de: 'Kroatien' },
  'Hollanda': { en: 'Netherlands', de: 'Niederlande' },
  'Irak': { en: 'Iraq', de: 'Irak' },
  'İngiltere': { en: 'England', de: 'England' },
  'İran': { en: 'Iran', de: 'Iran' },
  'İrlanda': { en: 'Ireland', de: 'Irland' },
  'İskoçya': { en: 'Scotland', de: 'Schottland' },
  'İspanya': { en: 'Spain', de: 'Spanien' },
  'İsrail': { en: 'Israel', de: 'Israel' },
  'İsveç': { en: 'Sweden', de: 'Schweden' },
  'İsviçre': { en: 'Switzerland', de: 'Schweiz' },
  'İtalya': { en: 'Italy', de: 'Italien' },
  'İzlanda': { en: 'Iceland', de: 'Island' },
  'Jamaika': { en: 'Jamaica', de: 'Jamaika' },
  'Japonya': { en: 'Japan', de: 'Japan' },
  'Kamerun': { en: 'Cameroon', de: 'Kamerun' },
  'Kanada': { en: 'Canada', de: 'Kanada' },
  'Karadağ': { en: 'Montenegro', de: 'Montenegro' },
  'Kazakistan': { en: 'Kazakhstan', de: 'Kasachstan' },
  'Kolombiya': { en: 'Colombia', de: 'Kolumbien' },
  'Kongo': { en: 'Congo', de: 'Kongo' },
  'Kongo DC': { en: 'DR Congo', de: 'DR Kongo' },
  'Kosova': { en: 'Kosovo', de: 'Kosovo' },
  'Kuzey Makedonya': { en: 'North Macedonia', de: 'Nordmazedonien' },
  'Macaristan': { en: 'Hungary', de: 'Ungarn' },
  'Madagaskar': { en: 'Madagascar', de: 'Madagaskar' },
  'Mali': { en: 'Mali', de: 'Mali' },
  'Martinik': { en: 'Martinique', de: 'Martinique' },
  'Meksika': { en: 'Mexico', de: 'Mexiko' },
  'Mısır': { en: 'Egypt', de: 'Ägypten' },
  'Nijerya': { en: 'Nigeria', de: 'Nigeria' },
  'Norveç': { en: 'Norway', de: 'Norwegen' },
  'Özbekistan': { en: 'Uzbekistan', de: 'Usbekistan' },
  'Paraguay': { en: 'Paraguay', de: 'Paraguay' },
  'Peru': { en: 'Peru', de: 'Peru' },
  'Polonya': { en: 'Poland', de: 'Polen' },
  'Portekiz': { en: 'Portugal', de: 'Portugal' },
  'Romanya': { en: 'Romania', de: 'Rumänien' },
  'Rusya': { en: 'Russia', de: 'Russland' },
  'Senegal': { en: 'Senegal', de: 'Senegal' },
  'Sırbistan': { en: 'Serbia', de: 'Serbien' },
  'Slovakya': { en: 'Slovakia', de: 'Slowakei' },
  'Slovenya': { en: 'Slovenia', de: 'Slowenien' },
  'Surinam': { en: 'Suriname', de: 'Suriname' },
  'Şili': { en: 'Chile', de: 'Chile' },
  'Togo': { en: 'Togo', de: 'Togo' },
  'Tunus': { en: 'Tunisia', de: 'Tunesien' },
  'Türkiye': { en: 'Türkiye', de: 'Türkei' },
  'Ukrayna': { en: 'Ukraine', de: 'Ukraine' },
  'Uruguay': { en: 'Uruguay', de: 'Uruguay' },
  'Venezuela': { en: 'Venezuela', de: 'Venezuela' },
  'Yeşil Burun Adaları': { en: 'Cape Verde', de: 'Kap Verde' },
  'Yunanistan': { en: 'Greece', de: 'Griechenland' },
  'Çekya': { en: 'Czech Republic', de: 'Tschechien' },

  // Injury Reasons (TR -> EN / DE)
  'Akciğer sönmesi (pnömotoraks)': { en: 'Pneumothorax', de: 'Pneumothorax' },
  'Alt bacak kırığı': { en: 'Lower leg fracture', de: 'Unterschenkelbruch' },
  'Ameliyat': { en: 'Surgery', de: 'Operation' },
  'Apandisit': { en: 'Appendicitis', de: 'Blinddarmentzündung' },
  'Apandisit ameliyatı': { en: 'Appendectomy', de: 'Blinddarmoperation' },
  'Arka adale (hamstring) gerilmesi': { en: 'Hamstring strain', de: 'Oberschenkelzerrung' },
  'Arka adale (hamstring) kas sakatlığı': { en: 'Hamstring muscle injury', de: 'Muskelverletzung Oberschenkel' },
  'Arka adale (hamstring) sakatlığı': { en: 'Hamstring injury', de: 'Oberschenkelverletzung' },
  'Artroskopi (eklem ameliyatı)': { en: 'Arthroscopy', de: 'Arthroskopie' },
  'Ayak bileği ameliyatı': { en: 'Ankle surgery', de: 'Sprunggelenk-Operation' },
  'Ayak bileği bağ yırtığı': { en: 'Ankle ligament tear', de: 'Bänderriss Sprunggelenk' },
  'Ayak bileği burkulması': { en: 'Ankle sprain', de: 'Sprunggelenkverstauchung' },
  'Ayak bileği eklem kapsülü yırtığı': { en: 'Capsular tear of ankle joint', de: 'Kapselriss Sprunggelenk' },
  'Ayak bileği iç bağ yırtığı': { en: 'Inner ligament tear in ankle joint', de: 'Innenbandriss Sprunggelenk' },
  'Ayak bileği problemi': { en: 'Ankle problems', de: 'Sprunggelenkprobleme' },
  'Ayak bileği sakatlığı': { en: 'Ankle injury', de: 'Sprunggelenkverletzung' },
  'Ayak bileği yan bağ yırtığı': { en: 'Collateral ankle ligament tear', de: 'Außenbandriss Sprunggelenk' },
  'Ayak bileğinde ezilme': { en: 'Bruise on ankle', de: 'Sprunggelenkprellung' },
  'Ayak ezilmesi': { en: 'Foot bruise', de: 'Fußprellung' },
  'Ayak parmağı kırığı': { en: 'Broken toe', de: 'Zehbruch' },
  'Ayak parmağı sakatlığı': { en: 'Toe injury', de: 'Zehenverletzung' },
  'Ayak sakatlığı': { en: 'Foot injury', de: 'Fußverletzung' },
  'Ayak tarak kemiği kırığı': { en: 'Metatarsal fracture', de: 'Mittelfußbruch' },
  'Aşil tendonu problemi': { en: 'Achilles tendon problems', de: 'Achillessehnenprobleme' },
  'Bacak sakatlığı': { en: 'Leg injury', de: 'Beinverletzung' },
  'Bademcik iltihabı': { en: 'Tonsillitis', de: 'Mandelentzündung' },
  'Baldır gerilmesi': { en: 'Calf strain', de: 'Wadenzerrung' },
  'Baldır kası sertliği': { en: 'Calf stiffness', de: 'Wadenverhärtung' },
  'Baldır kası yırtığı': { en: 'Calf muscle tear', de: 'Wadenmuskelriss' },
  'Baldır problemi': { en: 'Calf problems', de: 'Wadenprobleme' },
  'Baldır sakatlığı': { en: 'Calf injury', de: 'Wadenverletzung' },
  'Bağ esnemesi': { en: 'Ligament stretching', de: 'Bänderdehnung' },
  'Bağ sakatlığı': { en: 'Ligament injury', de: 'Bänderverletzung' },
  'Bağ yırtığı': { en: 'Torn ligaments', de: 'Bänderriss' },
  'Bağırsak virüsü': { en: 'Intestinal virus', de: 'Magen-Darm-Virus' },
  'Baş sakatlığı': { en: 'Head injury', de: 'Kopfverletzung' },
  'Bel / sırt problemi': { en: 'Back problems', de: 'Rückenprobleme' },
  'Bel / sırt sakatlığı': { en: 'Back injury', de: 'Rückenverletzung' },
  'Bel ağrısı (lumbago)': { en: 'Lumbago', de: 'Hexenschuss' },
  'Bel fıtığı': { en: 'Herniated disc', de: 'Bandscheibenvorfall' },
  'Bel omuru kırığı': { en: 'Lumbar vertebra fracture', de: 'Lendenwirbelbruch' },
  'Belirtilmemiş sakatlık': { en: 'Unspecified injury', de: 'Unbekannte Verletzung' },
  'Beyin sarsıntısı': { en: 'Concussion', de: 'Gehirnerschütterung' },
  'Boyun sakatlığı': { en: 'Neck injury', de: 'Nackenverletzung' },
  'Burkulma': { en: 'Sprain', de: 'Verstauchung' },
  'Burun ameliyatı': { en: 'Nose surgery', de: 'Nasen-Operation' },
  'Burun kemiği kırığı': { en: 'Broken nose bone', de: 'Nasenbeinbruch' },
  'Darbe': { en: 'Knock', de: 'Schlag / Prellung' },
  'Dinlenme': { en: 'Rest', de: 'Trainingspause / Ruhe' },
  'Dirsek sakatlığı': { en: 'Elbow injury', de: 'Ellenbogenverletzung' },
  'Diz ameliyatı': { en: 'Knee surgery', de: 'Knie-Operation' },
  'Diz ezilmesi': { en: 'Knee bruise', de: 'Knieprellung' },
  'Diz iç yan bağ esnemesi': { en: 'Inner ligament stretch of the knee', de: 'Innenbanddehnung Knie' },
  'Diz iç yan bağ yırtığı': { en: 'Inner knee ligament tear', de: 'Innenbandriss Knie' },
  'Diz problemi': { en: 'Knee problems', de: 'Knieprobleme' },
  'Diz sakatlığı': { en: 'Knee injury', de: 'Knieverletzung' },
  'Dizde iltihaplanma': { en: 'Inflammation in the knee', de: 'Knieentzündung' },
  'Dizde ödem': { en: 'Edema in the knee', de: 'Knieödem' },
  'Dolaşım problemi': { en: 'Circulation problems', de: 'Kreislaufprobleme' },
  'Dış ayak bileği bağ yırtığı': { en: 'Torn lateral ankle ligament', de: 'Außenbandriss Sprunggelenk' },
  'Dış menisküs yırtığı': { en: 'Tear of the lateral meniscus', de: 'Außenmeniskusriss' },
  'Dış yan bağ problemi': { en: 'Outer ligament problems', de: 'Außenbandprobleme' },
  'Dış yan bağ yırtığı': { en: 'Outer ligament tear', de: 'Außenbandriss' },
  'Eklem kapsülü sakatlığı': { en: 'Capsular injury', de: 'Kapselverletzung' },
  'El bileği (skafoid) kemiği kırığı': { en: 'Scaphoid fracture', de: 'Kahnbeinbruch' },
  'El kırığı': { en: 'Broken hand', de: 'Handbruch' },
  'El sakatlığı': { en: 'Hand injury', de: 'Handverletzung' },
  'El tarak kemiği kırığı': { en: 'Metacarpal fracture', de: 'Mittelhandbruch' },
  'Elmacık kemiği ezilmesi': { en: 'Cheekbone bruise', de: 'Jochbeinprellung' },
  'Elmacık kemiği kırığı': { en: 'Broken cheekbone', de: 'Jochbeinbruch' },
  'Enfeksiyon': { en: 'Infection', de: 'Infektion' },
  'Ezilme / darbe': { en: 'Bruise / Knock', de: 'Prellung' },
  'Fibula kemiği kırığı': { en: 'Broken fibula', de: 'Wadenbeinbruch' },
  'Grip': { en: 'Flu', de: 'Grippe' },
  'Grip (İnfluenza)': { en: 'Influenza', de: 'Influenza' },
  'Gıda zehirlenmesi': { en: 'Food poisoning', de: 'Lebensmittelvergiftung' },
  'Hafif darbe': { en: 'Minor knock', de: 'Leichte Prellung' },
  'Hastalık': { en: 'Illness', de: 'Erkrankung' },
  'Kaburga ezilmesi': { en: 'Bruised ribs', de: 'Rippenprellung' },
  'Kaburga kırığı': { en: 'Rib fracture', de: 'Rippenbruch' },
  'Kalça ezilmesi': { en: 'Hip bruise', de: 'Hüftprellung' },
  'Kalça problemi': { en: 'Hip problems', de: 'Hüftprobleme' },
  'Kalça sakatlığı': { en: 'Hip injury', de: 'Hüftverletzung' },
  'Karantina': { en: 'Quarantine', de: 'Quarantäne' },
  'Karın bölgesi problemi': { en: 'Abdominal problems', de: 'Bauchmuskelprobleme' },
  'Karın kası sakatlığı': { en: 'Abdominal muscle injury', de: 'Bauchmuskelverletzung' },
  'Kas demeti yırtığı': { en: 'Torn muscle bundle', de: 'Muskelbündelriss' },
  'Kas gerilmesi': { en: 'Muscle strain', de: 'Muskelzerrung' },
  'Kas kasılması (kontraktür)': { en: 'Muscle contracture', de: 'Muskelkontraktur' },
  'Kas lifi yırtığı': { en: 'Torn muscle fiber', de: 'Muskelfaserriss' },
  'Kas problemi': { en: 'Muscular problems', de: 'Muskelprobleme' },
  'Kas sakatlığı': { en: 'Muscle injury', de: 'Muskelverletzung' },
  'Kas yorgunluğu': { en: 'Muscle fatigue', de: 'Muskelermüdung' },
  'Kas yırtığı': { en: 'Muscle tear', de: 'Muskelriss' },
  'Kasık ameliyatı': { en: 'Groin surgery', de: 'Leisten-Operation' },
  'Kasık fıtığı': { en: 'Inguinal hernia', de: 'Leistenbruch' },
  'Kasık gerilmesi': { en: 'Groin strain', de: 'Leistenzerrung' },
  'Kasık kemiği iltihabı': { en: 'Inflammation of pubic bone', de: 'Schambeinentzündung' },
  'Kasık kemiği tahrişi': { en: 'Pubic bone irritation', de: 'Schambeinreizung' },
  'Kasık problemi': { en: 'Groin problems', de: 'Leistenprobleme' },
  'Kasık sakatlığı': { en: 'Groin injury', de: 'Leistenverletzung' },
  'Kaval bölgesi ezilmesi': { en: 'Shin bruise', de: 'Schienbeinprellung' },
  'Kaval bölgesi sakatlığı': { en: 'Shin injury', de: 'Schienbeinverletzung' },
  'Kaval kemiği kırığı': { en: 'Broken tibia', de: 'Schienbeinbruch' },
  'Kaş / göz çevresi kırığı': { en: 'Eyebrow fracture', de: 'Augenbogenbruch' },
  'Kemik ezilmesi': { en: 'Bone bruise', de: 'Knochenprellung' },
  'Kemik kırığı (parçalı)': { en: 'Bone splintering', de: 'Knochensplitterung' },
  'Kemik stres reaksiyonu': { en: 'Bone stress reaction', de: 'Knochenödem / Stressreaktion' },
  'Kemik ödemi': { en: 'Bone edema', de: 'Knochenmarksödem' },
  'Kondisyon eksikliği': { en: 'Fitness deficit', de: 'Trainingsrückstand' },
  'Koronavirüs (COVID-19)': { en: 'Coronavirus (COVID-19)', de: 'Coronavirus (COVID-19)' },
  'Köprücük kemiği kırığı': { en: 'Broken collarbone', de: 'Schlüsselbeinbruch' },
  'Kıkırdak hasarı': { en: 'Cartilage damage', de: 'Knorpelschaden' },
  'Kısmi kas yırtığı': { en: 'Partial muscle tear', de: 'Teilmuskelriss' },
  'Menisküs hasarı': { en: 'Meniscus damage', de: 'Meniskusschaden' },
  'Menisküs sakatlığı': { en: 'Meniscus injury', de: 'Meniskusverletzung' },
  'Menisküs yırtığı': { en: 'Meniscus tear', de: 'Meniskusriss' },
  'Mide gribi': { en: 'Stomach flu', de: 'Magen-Darm-Grippe' },
  'Mide problemi': { en: 'Stomach problems', de: 'Magenprobleme' },
  'Omurgada iltihaplanma': { en: 'Spine inflammation', de: 'Wirbelsäulenentzündung' },
  'Omuz kırığı': { en: 'Broken shoulder', de: 'Schulterbruch' },
  'Omuz sakatlığı': { en: 'Shoulder injury', de: 'Schulterverletzung' },
  'Parmak kırığı': { en: 'Broken finger', de: 'Fingerbruch' },
  'Pubalji (kasık ağrısı)': { en: 'Pubalgia', de: 'Schambeinentzündung (Pubalgie)' },
  'Sindezmoz bağ yırtığı': { en: 'Syndesmosis ligament tear', de: 'Syndesmosebandriss' },
  'Sol kalça fleksörü problemi': { en: 'Left hip flexor problems', de: 'Hüftbeugerprobleme links' },
  'Soğuk algınlığı': { en: 'Common cold', de: 'Erkältung' },
  'Tendinit (tendon iltihabı)': { en: 'Tendonitis', de: 'Sehnenentzündung' },
  'Tendon yırtığı': { en: 'Tendon tear', de: 'Sehnenriss' },
  'Topuk sakatlığı': { en: 'Heel injury', de: 'Fersenverletzung' },
  'Uyluk (üst adale) problemi': { en: 'Thigh problems', de: 'Oberschenkelprobleme' },
  'Uyluk kemiği kırığı': { en: 'Femoral fracture', de: 'Oberschenkelbruch' },
  'Uyluk ve kalça kası gerilmesi': { en: 'Thigh and gluteal strain', de: 'Oberschenkel- und Gesäßzerrung' },
  'Uylukta kas darbesi': { en: 'Dead leg', de: 'Pferdekuss' },
  'Viral enfeksiyon': { en: 'Viral infection', de: 'Virusinfektion' },
  'Yan bağ sakatlığı': { en: 'Collateral ligament injury', de: 'Außen-/Innenbandverletzung' },
  'Yan bağ yırtığı': { en: 'Collateral ligament tear', de: 'Seitenbandriss' },
  'Yanık': { en: 'Burn injury', de: 'Verbrennung' },
  'Yüksek ateş': { en: 'Fever', de: 'Fieber' },
  'Yüz sakatlığı': { en: 'Facial injury', de: 'Gesichtsverletzung' },
  'Zatürre': { en: 'Pneumonia', de: 'Lungenentzündung' },
  'Çapraz bağ gerilmesi': { en: 'Cruciate ligament strain', de: 'Kreuzbandzerrung' },
  'Çapraz bağ sakatlığı': { en: 'Cruciate ligament injury', de: 'Kreuzbandverletzung' },
  'Çapraz bağ yırtığı': { en: 'Cruciate ligament tear', de: 'Kreuzbandriss' },
  'Çene kırığı': { en: 'Broken jaw', de: 'Kieferbruch' },
  'Ön kol kırığı': { en: 'Forearm fracture', de: 'Unterarmbruch' },
  'Üst bacak (uyluk) kas yırtığı': { en: 'Torn thigh muscle', de: 'Oberschenkelmuskelriss' },
  'İltihaplanma': { en: 'Inflammation', de: 'Entzündung' },
  'İç bağ gerilmesi': { en: 'Internal ligament strain', de: 'Innenbandzerrung' },
  'İç uyluk (addüktör) ağrısı': { en: 'Adductor pain', de: 'Adduktorenschmerzen' },
  'İç uyluk (addüktör) kas lifi yırtığı': { en: 'Torn adductor muscle fiber', de: 'Muskelfaserriss Adduktoren' },
  'İç uyluk (addüktör) sakatlığı': { en: 'Adductor injury', de: 'Adduktorenverletzung' },
  'İç yan bağ sakatlığı': { en: 'Inner ligament injury', de: 'Innenbandverletzung' },

  // Multi-League Hub, Club & Player Pages
  'En Yüksek Reyting': { en: 'Highest Rating', de: 'Höchste Bewertung' },
  'Detay için maça tıklayın': { en: 'Click a match for details', de: 'Für Details auf ein Spiel klicken' },
  "Haftanın Altın 11'i Hazırlanıyor": { en: 'Team of the Week Loading', de: 'Elf des Spieltags wird erstellt' },
  'Öne Çıkan Kulüpler': { en: 'Featured Clubs', de: 'Top-Vereine' },
  'İlk 6 Sıra': { en: 'Top 6', de: 'Top 6' },
  'Sezon Kadrosu & İstatistikler': { en: 'Season Squad & Statistics', de: 'Saisonkader & Statistiken' },
  'Oynanan Maçlar': { en: 'Matches Played', de: 'Gespielte Spiele' },
  'Maç Bazlı Performans Günlüğü': { en: 'Match-by-Match Performance Log', de: 'Spiel-für-Spiel Leistungsprotokoll' },
  'Transfer Geçmişi': { en: 'Transfer History', de: 'Transferhistorie' },
  'Eski Kulüp': { en: 'From Club', de: 'Abgebender Verein' },
  'Yeni Kulüp': { en: 'To Club', de: 'Aufnehmender Verein' },
  'Tür': { en: 'Type', de: 'Art' },
  'Toplam xG': { en: 'Total xG', de: 'xG gesamt' },
  'Toplam xA': { en: 'Total xA', de: 'xA gesamt' },
  'Gerçek piyasa değerleri günlük profil kotasıyla otomatik eklenir': {
    en: 'Real market values populate automatically via daily profile quota',
    de: 'Echte Marktwerte werden automatisch über das tägliche Profilkontingent ergänzt',
  },
  'Turso & ISR Canlı Veri Katmanı': {
    en: 'Turso & ISR Live Data Layer',
    de: 'Turso & ISR Live-Datenschicht',
  },
  'Sezon Performans Özeti': { en: 'Season Performance Summary', de: 'Saison-Leistungsübersicht' },
  "Sezonun 11'i": { en: 'Team of the Season', de: 'Elf der Saison' },
  'Detaylı maç verileri geldikçe sıralama oluşacaktır.': {
    en: 'Rankings will populate as detailed match data arrives.',
    de: 'Ranglisten werden gefüllt, sobald detaillierte Spieldaten vorliegen.',
  },
  'Günlük otomatik veri toplayıcı maç detaylarını ve kadroları indirdikçe haftalık Altın 11 burada oluşacaktır.': {
    en: 'Team of the Week will appear here as the daily harvester downloads match details and lineups.',
    de: 'Die Elf des Spieltags erscheint hier, sobald der tägliche Sammler Spieldetails und Aufstellungen lädt.',
  },
};

const TR_MONTHS: Record<string, { en: string; de: string }> = {
  Oca: { en: 'Jan', de: 'Jan' },
  'Şub': { en: 'Feb', de: 'Feb' },
  Mar: { en: 'Mar', de: 'Mär' },
  Nis: { en: 'Apr', de: 'Apr' },
  May: { en: 'May', de: 'Mai' },
  Haz: { en: 'Jun', de: 'Jun' },
  Tem: { en: 'Jul', de: 'Jul' },
  'Ağu': { en: 'Aug', de: 'Aug' },
  Eyl: { en: 'Sep', de: 'Sep' },
  Eki: { en: 'Oct', de: 'Okt' },
  Kas: { en: 'Nov', de: 'Nov' },
  Ara: { en: 'Dec', de: 'Dez' },
};

function translateSegment(seg: string, lang: Exclude<Locale, 'tr'>): string {
  const exact = EXACT_TRANSLATIONS[seg];
  if (exact) return exact[lang];

  // Dynamic round / age / count / date patterns
  let m: RegExpMatchArray | null;

  if ((m = seg.match(/^(\d+(?:\.\d+)?|-?\d+(?:\.\d+)?)°C\s*·\s*(.+)$/))) {
    const condRaw = m[2].trim();
    const condTranslated = EXACT_TRANSLATIONS[condRaw]?.[lang] ?? condRaw;
    return `${m[1]}°C · ${condTranslated}`;
  }
  if ((m = seg.match(/^(\d+)\.\s*Hafta$/))) {
    return lang === 'en' ? `Round ${m[1]}` : `${m[1]}. Spieltag`;
  }
  if ((m = seg.match(/^(\d+)\.\s*Hafta Özeti$/))) {
    return lang === 'en' ? `Round ${m[1]} Highlights` : `Highlights ${m[1]}. Spieltag`;
  }
  if ((m = seg.match(/^(\d+)\.\s*Haftanın Altın 11'i \(([\d-]+)\)$/))) {
    return lang === 'en'
      ? `Round ${m[1]} Team of the Week (${m[2]})`
      : `Elf des ${m[1]}. Spieltags (${m[2]})`;
  }
  if ((m = seg.match(/^Sezonun Altın 11'i \(([\d-]+)\)$/))) {
    return lang === 'en'
      ? `Team of the Season (${m[1]})`
      : `Elf der Saison (${m[1]})`;
  }
  if ((m = seg.match(/^Gelecek Program\s*·\s*(\d+)\.\s*Hafta$/))) {
    return lang === 'en'
      ? `Upcoming Schedule · Round ${m[1]}`
      : `Kommender Spielplan · ${m[1]}. Spieltag`;
  }
  if ((m = seg.match(/^Son Senkronizasyon:\s*(.+)$/))) {
    return lang === 'en' ? `Last Sync: ${m[1]}` : `Letzter Sync: ${m[1]}`;
  }
  if ((m = seg.match(/^CANLI\s*·\s*(.+)$/))) {
    const rest = m[1].trim();
    const mapped =
      rest === '1. Yarı'
        ? lang === 'en' ? '1st Half' : '1. HZ'
        : rest === '2. Yarı'
          ? lang === 'en' ? '2nd Half' : '2. HZ'
          : rest === 'Devre Arası'
            ? lang === 'en' ? 'HT' : 'HZ'
            : rest === 'Canlı'
              ? 'LIVE'
              : rest;
    return lang === 'en' ? `LIVE · ${mapped}` : `LIVE · ${mapped}`;
  }
  if ((m = seg.match(/^([0-9]{4}\/[0-9]{2}) Sezonu$/))) {
    return lang === 'en' ? `${m[1]} Season` : `Saison ${m[1]}`;
  }
  if ((m = seg.match(/^2026 \((\d+)H\)$/))) {
    return lang === 'en' ? `2026 (R${m[1]})` : `2026 (${m[1]}. Sp.)`;
  }
  if ((m = seg.match(/^Tümü \((\d+)\)$/))) {
    return lang === 'en' ? `All (${m[1]})` : `Alle (${m[1]})`;
  }
  if ((m = seg.match(/^(\d+) yaş$/))) {
    return lang === 'en' ? `${m[1]} yrs` : `${m[1]} J.`;
  }
  if ((m = seg.match(/^(\d+) Gol$/))) {
    return lang === 'en' ? `${m[1]} Goals` : `${m[1]} Tore`;
  }
  if ((m = seg.match(/^(\d+) Asist$/))) {
    return lang === 'en' ? `${m[1]} Assists` : `${m[1]} Vorlagen`;
  }
  if ((m = seg.match(/^(\d+)\s+Maç$/i))) {
    return lang === 'en' ? `${m[1]} Matches` : `${m[1]} Spiele`;
  }
  if ((m = seg.match(/^(\d+)\s+ay kaldı(\s*·\s*Kritik)?$/))) {
    return lang === 'en'
      ? `${m[1]} months left${m[2] ? ' · Critical' : ''}`
      : `${m[1]} Monate übrig${m[2] ? ' · Kritisch' : ''}`;
  }
  if ((m = seg.match(/^(\d+) Futbolcu$/))) {
    return lang === 'en' ? `${m[1]} Players` : `${m[1]} Spieler`;
  }
  if ((m = seg.match(/^(\d+) İstatistik$/))) {
    return lang === 'en' ? `${m[1]} Stats` : `${m[1]} Statistiken`;
  }
  if ((m = seg.match(/^(\d+) Şut Bölgesi$/))) {
    return lang === 'en' ? `${m[1]} Shot Zones` : `${m[1]} Schusszonen`;
  }
  if ((m = seg.match(/^(\d+) Olay$/))) {
    return lang === 'en' ? `${m[1]} Events` : `${m[1]} Ereignisse`;
  }
  if ((m = seg.match(/^(\d+) Gün$/))) {
    return lang === 'en' ? `${m[1]} Days` : `${m[1]} Tage`;
  }
  if ((m = seg.match(/^(\d+)\s+G$/))) {
    return lang === 'en' ? `${m[1]} D` : `${m[1]} T`;
  }
  if ((m = seg.match(/^(\d+) maçta$/))) {
    return lang === 'en' ? `in ${m[1]} matches` : `in ${m[1]} Spielen`;
  }
  if ((m = seg.match(/^Kurtarış: %(.+)$/))) {
    return lang === 'en' ? `Saves: ${m[1]}%` : `Paraden: ${m[1]}%`;
  }
  if ((m = seg.match(/^Süre: (.+)$/))) {
    return lang === 'en' ? `Min: ${m[1]}` : `Min.: ${m[1]}`;
  }
  if ((m = seg.match(/^(.+?) Bölgesi Şutları$/))) {
    const zoneTr = m[1];
    const zoneTranslated = EXACT_TRANSLATIONS[zoneTr]?.[lang] ?? zoneTr;
    return lang === 'en' ? `${zoneTranslated} Zone Shots` : `Schüsse ${zoneTranslated}`;
  }
  if ((m = seg.match(/^Anatomik İskelet Haritası \((Ön|Arka) Görünüm\)$/))) {
    const face = m[1] === 'Ön' ? (lang === 'en' ? 'Front View' : 'Vorderansicht') : lang === 'en' ? 'Back View' : 'Rückansicht';
    return lang === 'en' ? `Anatomical Injury Map (${face})` : `Anatomische Verletzungskarte (${face})`;
  }
  if ((m = seg.match(/^(.+?) arması$/))) {
    return lang === 'en' ? `${m[1]} crest` : `${m[1]} Wappen`;
  }
  if ((m = seg.match(/^(.+?) Kadrosu & Taktik DNA$/))) {
    return lang === 'en' ? `${m[1]} Squad & Tactical DNA` : `${m[1]} Kader & Taktik-DNA`;
  }
  if ((m = seg.match(/^(\d{2}) (Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara) (\d{4})$/))) {
    const mon = TR_MONTHS[m[2]]?.[lang] ?? m[2];
    return `${m[1]} ${mon} ${m[3]}`;
  }
  if ((m = seg.match(/^(\d+) Gol \(xG: (.+)\)$/))) {
    return lang === 'en' ? `${m[1]} Goals (xG: ${m[2]})` : `${m[1]} Tore (xG: ${m[2]})`;
  }
  if ((m = seg.match(/^(\d+) Sarı$/))) {
    return lang === 'en' ? `${m[1]} Yellow` : `${m[1]} Gelb`;
  }
  if ((m = seg.match(/^(\d+) Kırmızı$/))) {
    return lang === 'en' ? `${m[1]} Red` : `${m[1]} Rot`;
  }
  if (seg.includes('Trendyol Süper Lig') && seg.includes('itibarıyla')) {
    const mm = seg.match(/^([^\s]+)\s+Trendyol Süper Lig\s+\((\d+)\.\s*Hafta itibarıyla\)/);
    if (mm) {
      return lang === 'en'
        ? `${mm[1]} Trendyol Süper Lig (as of Round ${mm[2]}) last updated timestamp and round completion status.`
        : `${mm[1]} Trendyol Süper Lig (Stand ${mm[2]}. Spieltag) Zeitstempel der letzten Aktualisierung und Spieltags-Fortschritt.`;
    }
  }
  if (seg.includes('seyirci)')) {
    return seg.replace('seyirci)', lang === 'en' ? 'capacity)' : 'Plätze)');
  }
  if ((m = seg.match(/^Boy:\s*(.+)$/))) {
    return lang === 'en' ? `Height: ${m[1]}` : `Größe: ${m[1]}`;
  }
  if ((m = seg.match(/^Ayak:\s*(.+)$/))) {
    const val = m[1].trim();
    const tr = EXACT_TRANSLATIONS[val]?.[lang] ?? val;
    return lang === 'en' ? `Foot: ${tr}` : `Fuß: ${tr}`;
  }
  if ((m = seg.match(/^Yan Mevki:\s*(.+)$/))) {
    const translatedList = m[1]
      .split(',')
      .map((item) => {
        const clean = item.trim();
        return EXACT_TRANSLATIONS[clean]?.[lang] ?? clean;
      })
      .join(', ');
    return lang === 'en' ? `Secondary Pos: ${translatedList}` : `Nebenposition: ${translatedList}`;
  }
  if ((m = seg.match(/^Kaynak:\s*(.+)$/))) {
    return lang === 'en' ? `Source: ${m[1]}` : `Quelle: ${m[1]}`;
  }
  if ((m = seg.match(/^Zirve:\s*(.+)$/))) {
    return lang === 'en' ? `Peak: ${m[1]}` : `Höchstwert: ${m[1]}`;
  }
  if ((m = seg.match(/^Zirve\s+(.+)$/))) {
    return lang === 'en' ? `Peak ${m[1]}` : `Höchstwert ${m[1]}`;
  }
  if ((m = seg.match(/^(.+?) Puan Durumu$/))) {
    return lang === 'en' ? `${m[1]} Standings` : `${m[1]} Tabelle`;
  }
  if ((m = seg.match(/^(.+?) En Değerli (\d+) Futbolcusu$/))) {
    return lang === 'en'
      ? `${m[1]} Top ${m[2]} Most Valuable Players`
      : `${m[1]} Die ${m[2]} wertvollsten Spieler`;
  }
  if ((m = seg.match(/^(.+?) Sezonun En İyi (\d+) Performansı$/))) {
    return lang === 'en'
      ? `${m[1]} Top ${m[2]} Season Performers`
      : `${m[1]} Top ${m[2]} Saisonleistungen`;
  }
  if ((m = seg.match(/^(.+?) Öne Çıkan Kulüpler$/))) {
    return lang === 'en' ? `${m[1]} Featured Clubs` : `${m[1]} Top-Vereine`;
  }
  if ((m = seg.match(/^(.+?) Genel Bakış$/))) {
    return lang === 'en' ? `${m[1]} Overview` : `${m[1]} Übersicht`;
  }
  if ((m = seg.match(/^(\d+) oyuncu profili senkronize edildi$/))) {
    return lang === 'en'
      ? `${m[1]} player profiles synced`
      : `${m[1]} Spielerprofile synchronisiert`;
  }
  if ((m = seg.match(/^(\d+) Takım$/))) {
    return lang === 'en' ? `${m[1]} Teams` : `${m[1]} Teams`;
  }
  if ((m = seg.match(/^(\d+) Futbolcu$/))) {
    return lang === 'en' ? `${m[1]} Players` : `${m[1]} Spieler`;
  }
  if ((m = seg.match(/^(\d+) Kayıt$/))) {
    return lang === 'en' ? `${m[1]} Records` : `${m[1]} Einträge`;
  }
  if ((m = seg.match(/^Risk:\s*(.+)$/))) {
    const val = m[1].trim();
    const tr = EXACT_TRANSLATIONS[val]?.[lang] ?? val;
    return lang === 'en' ? `Risk: ${tr}` : `Risiko: ${tr}`;
  }
  if ((m = seg.match(/^Sözleşme:\s*(.+)$/))) {
    return lang === 'en' ? `Contract: ${m[1]}` : `Vertrag: ${m[1]}`;
  }
  if ((m = seg.match(/^(\d+)\s*yaş$/))) {
    return lang === 'en' ? `Age ${m[1]}` : `${m[1]} Jahre`;
  }
  if ((m = seg.match(/^Av:\s*(.+)$/))) {
    return lang === 'en' ? `GD: ${m[1]}` : `TD: ${m[1]}`;
  }
  if ((m = seg.match(/^Sezonun Altın 11'i \((.+)\)$/))) {
    return lang === 'en' ? `Team of the Season (${m[1]})` : `Elf der Saison (${m[1]})`;
  }
  if ((m = seg.match(/^(\d+)\. Haftanın Altın 11'i \((.+)\)$/))) {
    return lang === 'en'
      ? `Round ${m[1]} Team of the Week (${m[2]})`
      : `Elf des ${m[1]}. Spieltags (${m[2]})`;
  }
  if ((m = seg.match(/^(\d+)\/(\d+) Sezonu$/))) {
    return lang === 'en' ? `${m[1]}/${m[2]} Season` : `Saison ${m[1]}/${m[2]}`;
  }
  if ((m = seg.match(/^(\d+)\/(\d+) Sezon Performans Özeti$/))) {
    return lang === 'en'
      ? `${m[1]}/${m[2]} Season Performance Summary`
      : `Saison ${m[1]}/${m[2]} Leistungsübersicht`;
  }
  if (seg.includes(', ')) {
    const parts = seg.split(',').map((item) => item.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.every((item) => Boolean(EXACT_TRANSLATIONS[item]))) {
      return parts.map((item) => EXACT_TRANSLATIONS[item][lang]).join(', ');
    }
  }

  return seg;
}

export function translateText(raw: string, lang: Locale): string {
  if (lang === 'tr' || !raw) return raw;

  const edgeMatch = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!edgeMatch) return raw;
  const [, leading, trimmed, trailing] = edgeMatch;
  if (!trimmed) return raw;

  const direct = EXACT_TRANSLATIONS[trimmed];
  if (direct) {
    return `${leading}${direct[lang]}${trailing}`;
  }

  if (trimmed.includes(' · ')) {
    const parts = trimmed.split(' · ').map((part) => translateSegment(part.trim(), lang));
    return `${leading}${parts.join(' · ')}${trailing}`;
  }

  if (trimmed.startsWith('· ')) {
    const rest = trimmed.slice(2).trim();
    return `${leading}· ${translateSegment(rest, lang)}${trailing}`;
  }

  if (trimmed.endsWith(' ·')) {
    const head = trimmed.slice(0, -2).trim();
    return `${leading}${translateSegment(head, lang)} ·${trailing}`;
  }

  const single = translateSegment(trimmed, lang);
  return `${leading}${single}${trailing}`;
}
