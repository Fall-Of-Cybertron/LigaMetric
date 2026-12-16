import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  PlayCircle,
  Trophy,
} from 'lucide-react';
import { getLeagueBySlug } from '@/lib/leagues';
import { getLeagueSummaryFromTurso } from '@/lib/turso-leagues';
import { formatDateTr } from '@/lib/format';
import { SuperLigHomeView } from '@/components/home/SuperLigHomeView';

export const revalidate = 300;

export default async function LeagueHubPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  if (slug === 'super-lig') {
    return <SuperLigHomeView />;
  }

  const league = getLeagueBySlug(slug);
  if (!league) {
    notFound();
  }

  const summary = await getLeagueSummaryFromTurso(slug);

  return (
    <div className="space-y-6">
      {/* League Header Banner */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl border border-[#1F2937] bg-[#090D16] flex items-center justify-center p-2 shrink-0">
              <img
                src={summary?.league.logo || league.logo}
                alt={league.name}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <img
                  src={summary?.league.flag || league.flag}
                  alt={league.country}
                  className="w-4 h-4 rounded-sm object-cover"
                />
                <span>{league.countryTr}</span>
                <span className="text-slate-600">·</span>
                <span className="tabular-nums font-semibold text-cyan-300">
                  {league.season}/27 Sezonu
                </span>
                {summary && summary.currentRound > 0 && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="tabular-nums text-emerald-300 font-semibold">
                      {summary.currentRound}. Hafta
                    </span>
                  </>
                )}
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50">{league.name}</h1>
              <p className="mt-1 text-xs text-slate-400">
                {summary
                  ? `Son güncelleme: ${summary.updatedAtTsi} · Turso & ISR Canlı Veri Katmanı`
                  : 'Çoklu lig veri katmanı için Turso bağlantısı bekleniyor.'}
              </p>
            </div>
          </div>

          {summary && (
            <div className="grid grid-cols-3 gap-2.5 text-xs shrink-0">
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3.5 py-2.5">
                <div className="text-[10px] text-slate-400">Oynanan Maç</div>
                <div className="tabular-nums text-sm font-black text-slate-100 mt-0.5">
                  {summary.finishedMatches} / {summary.totalMatches}
                </div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3.5 py-2.5">
                <div className="text-[10px] text-slate-400">Detaylı Analiz</div>
                <div className="tabular-nums text-sm font-black text-emerald-400 mt-0.5">
                  {summary.detailedMatches} ({summary.syncPercent}%)
                </div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3.5 py-2.5">
                <div className="text-[10px] text-slate-400">Sıradaki Maçlar</div>
                <div className="tabular-nums text-sm font-black text-cyan-300 mt-0.5">
                  {summary.upcomingMatches.length}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {!summary ? (
        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-sm text-amber-200 space-y-2">
          <p className="font-bold">Bu lig henüz Turso önbelleğine aktarılmadı.</p>
          <p className="text-xs text-amber-200/80">
            Canlı ortamda Vercel Environment Variables (<code>TURSO_DATABASE_URL</code>,{' '}
            <code>TURSO_AUTH_TOKEN</code>) tanımlandığında ve veri toplayıcı çalıştırıldığında puan
            durumu, fikstür ve gol krallığı verileri burada otomatik yayınlanır.
          </p>
          <Link
            href="/leagues/super-lig"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#090D16] px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-[#111827]"
          >
            Süper Lig Ana Sayfasına Dön →
          </Link>
        </section>
      ) : (
        <>
          {/* Standings + Top Scorers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-8 rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm sm:text-base font-bold text-slate-100">
                    {league.name} Puan Durumu
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {summary.standings.length} Takım
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#090D16]/80 text-[10.5px] uppercase text-slate-400 border-b border-[#1F2937]">
                    <tr>
                      <th className="px-3 py-2.5 w-8 text-center">#</th>
                      <th className="px-3 py-2.5">Takım</th>
                      <th className="px-2 py-2.5 text-center">O</th>
                      <th className="px-2 py-2.5 text-center">G</th>
                      <th className="px-2 py-2.5 text-center">B</th>
                      <th className="px-2 py-2.5 text-center">M</th>
                      <th className="px-2 py-2.5 text-center hidden sm:table-cell">A:Y</th>
                      <th className="px-2 py-2.5 text-center">Av</th>
                      <th className="px-3 py-2.5 text-right">Puan</th>
                      <th className="px-3 py-2.5 text-right hidden md:table-cell">Form</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F2937]/70">
                    {summary.standings.map((row) => {
                      const rankTone =
                        row.rank <= 4
                          ? 'text-emerald-400'
                          : row.rank === 5
                            ? 'text-cyan-400'
                            : row.rank >= summary.standings.length - 2
                              ? 'text-rose-400'
                              : 'text-slate-400';
                      return (
                        <tr key={row.teamId || row.teamName} className="hover:bg-[#1E293B]/60">
                          <td className={`px-3 py-2 text-center tabular-nums font-bold ${rankTone}`}>
                            {row.rank}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              {row.teamLogo ? (
                                <img
                                  src={row.teamLogo}
                                  alt={row.teamName}
                                  className="w-5 h-5 object-contain shrink-0"
                                />
                              ) : (
                                <span className="w-5 h-5 rounded-full bg-[#090D16] border border-[#1F2937] shrink-0" />
                              )}
                              <span className="font-semibold text-slate-100 truncate max-w-[170px]">
                                {row.teamName}
                              </span>
                            </div>
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums text-slate-300">
                            {row.played}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums text-slate-300">
                            {row.won}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums text-slate-300">
                            {row.drawn}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums text-slate-300">
                            {row.lost}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums text-slate-400 hidden sm:table-cell">
                            {row.goalsFor}:{row.goalsAgainst}
                          </td>
                          <td className="px-2 py-2 text-center tabular-nums text-slate-300">
                            {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-black text-slate-50">
                            {row.points}
                          </td>
                          <td className="px-3 py-2 hidden md:table-cell">
                            <div className="flex items-center justify-end gap-1">
                              {row.form.map((f, idx) => (
                                <span
                                  key={`${row.teamName}-f-${idx}`}
                                  className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center ${
                                    f === 'W'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : f === 'D'
                                        ? 'bg-amber-500/20 text-amber-300'
                                        : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {f}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Right Column: Top Scorers + Upcoming */}
            <div className="lg:col-span-4 space-y-5">
              <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-emerald-400" />
                    <h2 className="text-sm font-bold text-slate-100">Gol Krallığı</h2>
                  </div>
                  <span className="text-[10.5px] text-slate-400">
                    {summary.detailedMatches} maçtan
                  </span>
                </div>
                {summary.topScorers.length > 0 ? (
                  <div className="divide-y divide-[#1F2937]/70">
                    {summary.topScorers.slice(0, 10).map((sc, idx) => (
                      <div
                        key={`${sc.playerName}-${idx}`}
                        className="flex items-center justify-between px-4 py-2.5 text-xs hover:bg-[#1E293B]/40"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="tabular-nums w-4 text-[11px] font-bold text-slate-500">
                            {idx + 1}
                          </span>
                          {sc.teamLogo && (
                            <img
                              src={sc.teamLogo}
                              alt={sc.teamName}
                              className="w-4 h-4 object-contain shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-100 truncate">
                              {sc.playerName}
                            </div>
                            <div className="text-[10.5px] text-slate-400 truncate">
                              {sc.teamName}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 font-bold text-emerald-300">
                            {sc.goals}
                          </span>
                          {sc.assists > 0 && (
                            <span className="rounded bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 text-[10.5px] font-semibold text-cyan-300">
                              {sc.assists}A
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-xs text-slate-400">
                    Günlük kota sıradaki maç detaylarını indirdikçe gol krallığı burada oluşur.
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-cyan-400" />
                    <h2 className="text-sm font-bold text-slate-100">Yaklaşan Maçlar</h2>
                  </div>
                </div>
                <div className="divide-y divide-[#1F2937]/70">
                  {summary.upcomingMatches.slice(0, 10).map((fx) => (
                    <div key={fx.id} className="px-4 py-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                        <span>
                          {fx.round > 0 ? `${fx.round}. Hafta · ` : ''}
                          {formatDateTr(fx.date)} · {fx.kickoffTime}
                        </span>
                        <span className="text-cyan-300 font-semibold">{fx.state}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 font-semibold text-slate-100">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          {fx.homeLogo && (
                            <img src={fx.homeLogo} alt={fx.homeName} className="w-4 h-4 object-contain" />
                          )}
                          <span className="truncate">{fx.homeName}</span>
                        </span>
                        <span className="text-slate-500 text-[11px] shrink-0">
                          {fx.homeScore !== null && fx.awayScore !== null
                            ? `${fx.homeScore} - ${fx.awayScore}`
                            : 'vs'}
                        </span>
                        <span className="inline-flex items-center justify-end gap-1.5 truncate">
                          <span className="truncate text-right">{fx.awayName}</span>
                          {fx.awayLogo && (
                            <img src={fx.awayLogo} alt={fx.awayName} className="w-4 h-4 object-contain" />
                          )}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* Recent Results Grid */}
          <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm sm:text-base font-bold text-slate-100">
                  Son Maç Sonuçları &amp; Özetler
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 tabular-nums">
                Son {summary.recentMatches.length} maç
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
              {summary.recentMatches.slice(0, 18).map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#1F2937] bg-[#090D16]/85 p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between text-[10.5px] text-slate-400 tabular-nums">
                    <span>
                      {m.round > 0 ? `${m.round}. Hafta · ` : ''}
                      {formatDateTr(m.date)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {m.hasDetails && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-400"
                          aria-label="Detaylı Analiz Mevcut"
                        />
                      )}
                      {m.highlightUrl && (
                        <a
                          href={m.highlightUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-rose-500/15 border border-rose-500/35 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/25"
                        >
                          <PlayCircle className="w-3 h-3" />
                          <span>Özet</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-100">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      {m.homeLogo && (
                        <img
                          src={m.homeLogo}
                          alt={m.homeName}
                          className="w-5 h-5 object-contain shrink-0"
                        />
                      )}
                      <span className="truncate">{m.homeName}</span>
                    </div>
                    <span className="tabular-nums rounded-lg bg-[#111827] border border-[#1F2937] px-2.5 py-1 text-sm font-black text-emerald-300 shrink-0">
                      {m.homeScore} - {m.awayScore}
                    </span>
                    <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                      <span className="truncate text-right">{m.awayName}</span>
                      {m.awayLogo && (
                        <img
                          src={m.awayLogo}
                          alt={m.awayName}
                          className="w-5 h-5 object-contain shrink-0"
                        />
                      )}
                    </div>
                  </div>

                  {m.goalScorers.length > 0 && (
                    <div className="border-t border-[#1F2937]/70 pt-1.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                      {m.goalScorers.map((g, idx) => (
                        <span key={`${m.id}-g-${idx}`}>
                          ⚽ {g.playerName} ({g.minute}&apos;)
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
