'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, Radio, Trophy } from 'lucide-react';
import { allMatches, standingsData } from '@/lib/data';
import { formatDateTr } from '@/lib/format';
import { ClubBadge } from '@/components/common/ClubBadge';
import { useLiveData } from '@/components/live/LiveDataProvider';
import type { SyncUpcomingKickoff } from '@/types/football';

const LIVE_STATE_MAP: Record<string, string> = {
  'first half': '1. Yarı',
  '1st half': '1. Yarı',
  'half time': 'Devre Arası',
  halftime: 'Devre Arası',
  'second half': '2. Yarı',
  '2nd half': '2. Yarı',
  'in progress': 'Canlı',
  live: 'Canlı',
  'extra time': 'Uzatma',
  penalties: 'Penaltılar',
};

function isLiveState(state: string): boolean {
  return Boolean(LIVE_STATE_MAP[(state || '').trim().toLowerCase()]);
}

function getLiveBadgeText(fx: SyncUpcomingKickoff): string {
  const key = (fx.state || '').trim().toLowerCase();
  const label = LIVE_STATE_MAP[key];
  if (label) {
    return fx.clock ? `CANLI · ${fx.clock}'` : `CANLI · ${label}`;
  }
  return `${formatDateTr(fx.date)} · ${fx.kickoffTime}`;
}

export function LiveMatchTicker() {
  const { liveData, isLiveActive } = useLiveData();

  const liveMatches = useMemo(
    () => (liveData.liveAndUpcoming || []).filter((m) => isLiveState(m.state)),
    [liveData.liveAndUpcoming]
  );

  const nextUpcoming = useMemo(() => {
    const scheduled = (liveData.liveAndUpcoming || []).filter((m) => !isLiveState(m.state));
    const minRound = scheduled[0]?.round;
    return minRound ? scheduled.filter((m) => m.round === minRound).slice(0, 6) : scheduled.slice(0, 6);
  }, [liveData.liveAndUpcoming]);

  const activeRound = liveData.currentRound || standingsData.currentRound;

  const latestCompleted = useMemo(() => {
    const recentLive = (liveData.recentFinished || []).filter((m) => m.round === activeRound);
    if (recentLive.length > 0) return recentLive;
    return allMatches
      .filter((m) => m.round === activeRound)
      .map((m) => ({
        id: m.id,
        round: m.round,
        date: m.date,
        kickoffTime: m.kickoffTime,
        homeClubId: m.homeClubId,
        homeClubName: m.homeClubName,
        awayClubId: m.awayClubId,
        awayClubName: m.awayClubName,
        homeScore: m.homeScore,
        awayScore: m.awayScore,
        state: 'Finished',
      }));
  }, [liveData.recentFinished, activeRound]);

  const detailedMatchIdSet = useMemo(() => new Set(allMatches.map((m) => m.id)), []);

  return (
    <div className="pt-3 space-y-4">
      {(liveMatches.length > 0 || nextUpcoming.length > 0) && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              {isLiveActive ? (
                <>
                  <Radio className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                  Canlı &amp; Sıradaki Maçlar (15 Dk Otomatik Takip)
                </>
              ) : (
                <>
                  <CalendarClock className="w-3.5 h-3.5 text-cyan-400" />
                  Gelecek Program · {nextUpcoming[0]?.round ?? activeRound + 1}. Hafta
                </>
              )}
            </span>
            <span className="tabular-nums text-[10px] text-slate-500">
              Turso: {liveData.updatedAtTsi}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[...liveMatches, ...nextUpcoming].slice(0, 6).map((fx) => {
              const live = isLiveState(fx.state);
              return (
                <Link
                  key={`fx-${fx.id}`}
                  href="/matches"
                  className={`group flex flex-col gap-1.5 rounded-xl border px-3.5 py-2.5 transition-all ${
                    live
                      ? 'border-rose-500/50 bg-rose-500/10 hover:border-rose-400'
                      : 'border-[#1F2937] bg-[#090D16]/60 hover:border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 font-semibold">{fx.round}. Hafta</span>
                    <span
                      className={`tabular-nums font-bold ${
                        live ? 'text-rose-400 animate-pulse' : 'text-cyan-400'
                      }`}
                    >
                      {getLiveBadgeText(fx)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <ClubBadge clubId={fx.homeClubId} size="xs" />
                      <span className="text-xs font-medium truncate text-slate-100">
                        {fx.homeClubName}
                      </span>
                    </div>
                    <span
                      className={`tabular-nums shrink-0 rounded-lg border px-2 py-0.5 text-xs font-bold ${
                        live
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                          : 'bg-[#111827] border-[#1F2937] text-slate-300'
                      }`}
                    >
                      {live ? `${fx.homeScore} - ${fx.awayScore}` : fx.kickoffTime}
                    </span>
                    <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
                      <span className="text-xs font-medium truncate text-slate-100">
                        {fx.awayClubName}
                      </span>
                      <ClubBadge clubId={fx.awayClubId} size="xs" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-400">
            {activeRound}. Hafta Maç Sonuçları
          </span>
          <Link
            href="/matches"
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Tüm Maçlar <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {latestCompleted.map((m) => {
            const hasPage = detailedMatchIdSet.has(m.id);
            return (
              <Link
                key={m.id}
                href={hasPage ? `/matches/${m.id}` : '/matches'}
                className="group flex items-center justify-between gap-2 rounded-xl border border-[#1F2937] bg-[#090D16]/70 px-3.5 py-2.5 hover:border-cyan-500/50 hover:bg-[#1E293B]/60 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1 group-hover:text-cyan-300 transition-colors">
                  <ClubBadge clubId={m.homeClubId} size="xs" />
                  <span className="text-xs font-medium truncate">{m.homeClubName}</span>
                </div>
                <span className="tabular-nums shrink-0 rounded-lg bg-[#111827] border border-[#1F2937] group-hover:border-cyan-400/60 px-2.5 py-1 text-xs font-bold text-cyan-300 transition-colors">
                  {m.homeScore} - {m.awayScore}
                </span>
                <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right group-hover:text-cyan-300 transition-colors">
                  <span className="text-xs font-medium truncate">{m.awayClubName}</span>
                  <ClubBadge clubId={m.awayClubId} size="xs" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function LiveStandingsSnapshot() {
  const { liveData } = useLiveData();
  const topStandings = useMemo(
    () => (liveData.standings?.length ? liveData.standings : standingsData.standings).slice(0, 10),
    [liveData.standings]
  );

  return (
    <section className="lg:col-span-6 rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" />
          <h2 className="text-sm font-bold text-slate-100">Süper Lig Puan Durumu Özeti</h2>
        </div>
        <Link
          href="/standings"
          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
        >
          Tam Tablo &amp; Trendler <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#090D16]/80 text-[11px] uppercase text-slate-400 border-b border-[#1F2937]">
            <tr>
              <th className="sticky left-0 z-10 bg-[#090D16] px-3 py-2.5 font-semibold">Takım</th>
              <th className="px-2 py-2.5 text-center">O</th>
              <th className="px-2 py-2.5 text-center">G</th>
              <th className="px-2 py-2.5 text-center">B</th>
              <th className="px-2 py-2.5 text-center">M</th>
              <th className="px-2 py-2.5 text-center">AV</th>
              <th className="px-2 py-2.5 text-center">Form</th>
              <th className="px-3 py-2.5 text-right font-bold text-cyan-300">P</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2937]/70">
            {topStandings.map((row) => (
              <tr key={row.clubId} className="hover:bg-[#1E293B]/60 transition-colors">
                <td className="sticky left-0 z-10 bg-[#111827] px-3 py-2.5">
                  <Link
                    href={`/clubs/${row.clubId}`}
                    className="flex items-center gap-2 group min-w-[130px]"
                  >
                    <span
                      className={`tabular-nums w-5 text-[11px] font-bold ${
                        row.rank <= 2
                          ? 'text-emerald-400'
                          : row.rank <= 4
                            ? 'text-cyan-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {row.rank}
                    </span>
                    <ClubBadge clubId={row.clubId} size="xs" />
                    <span className="font-semibold text-slate-100 group-hover:text-cyan-300 truncate">
                      {row.clubName}
                    </span>
                  </Link>
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums text-slate-300">{row.overall.played}</td>
                <td className="px-2 py-2.5 text-center tabular-nums text-emerald-400">{row.overall.won}</td>
                <td className="px-2 py-2.5 text-center tabular-nums text-slate-400">{row.overall.drawn}</td>
                <td className="px-2 py-2.5 text-center tabular-nums text-rose-400">{row.overall.lost}</td>
                <td className="px-2 py-2.5 text-center tabular-nums text-slate-300">
                  {row.overall.goalDifference > 0
                    ? `+${row.overall.goalDifference}`
                    : row.overall.goalDifference}
                </td>
                <td className="px-2 py-2.5">
                  <div className="flex items-center justify-center gap-1">
                    {row.recentMatches.slice(0, 5).map((rm, idx) => (
                      <Link
                        key={`${row.clubId}-rm-${idx}`}
                        href={`/matches/${rm.matchId}`}
                        title={`${rm.opponentName} (${rm.score})`}
                        className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center transition-transform hover:scale-110 ${
                          rm.result === 'W'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                            : rm.result === 'D'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                        }`}
                      >
                        {rm.result === 'W' ? 'G' : rm.result === 'D' ? 'B' : 'M'}
                      </Link>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums font-bold text-slate-50">
                  {row.overall.points}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
