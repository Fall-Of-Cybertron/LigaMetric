'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Swords, CheckCircle2, XCircle, MapPin, CalendarClock, Radio } from 'lucide-react';
import type { Match } from '@/types/football';
import { formatDateTr } from '@/lib/format';
import { ClubBadge } from '@/components/common/ClubBadge';
import { useLiveData } from '@/components/live/LiveDataProvider';

const LIVE_STATE_LABELS: Record<string, string> = {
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

export function MatchesListInteractive({ matches }: { matches: Match[] }) {
  const { liveData } = useLiveData();
  const rounds = useMemo(() => {
    const set = Array.from(new Set(matches.map((m) => m.round))).sort((a, b) => b - a);
    return set;
  }, [matches]);

  const [selectedRound, setSelectedRound] = useState<number | 'ALL'>('ALL');

  const staticIds = useMemo(() => new Set(matches.map((m) => m.id)), [matches]);

  const upcomingList = useMemo(
    () => (liveData.liveAndUpcoming || []).slice(0, 12),
    [liveData.liveAndUpcoming]
  );

  const newlyFinishedLive = useMemo(
    () => (liveData.recentFinished || []).filter((rm) => !staticIds.has(rm.id)),
    [liveData.recentFinished, staticIds]
  );

  const visibleMatches = useMemo(() => {
    const base =
      selectedRound === 'ALL' ? matches : matches.filter((m) => m.round === selectedRound);
    return [...base].sort((a, b) => b.round - a.round || b.date.localeCompare(a.date));
  }, [matches, selectedRound]);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 uppercase tracking-wider">
            <Swords className="w-3.5 h-3.5" />
            Trendyol Süper Lig Fikstür &amp; Maçlar
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-50 mt-0.5">
            Analiz Edilen Maçlar, xG &amp; Poisson Doğrulamaları
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#090D16] p-1 rounded-xl border border-[#1F2937] text-xs">
          <button
            type="button"
            onClick={() => setSelectedRound('ALL')}
            className={`px-3 py-1.5 rounded-lg font-semibold ${
              selectedRound === 'ALL'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tümü ({matches.length})
          </button>
          {rounds.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedRound(r)}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                selectedRound === r
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {r}. Hafta
            </button>
          ))}
        </div>
      </section>

      {(upcomingList.length > 0 || newlyFinishedLive.length > 0) && selectedRound === 'ALL' && (
        <section className="rounded-2xl border border-[#1F2937] bg-[#111827] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
              <CalendarClock className="w-4 h-4 text-cyan-400" />
              Canlı &amp; Yaklaşan Fikstür (15 Dk Otomatik Skor Takibi)
            </div>
            <span className="tabular-nums text-[11px] text-slate-400">
              Son Senkronizasyon: {liveData.updatedAtTsi}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {newlyFinishedLive.map((rm) => (
              <div
                key={`nf-${rm.id}`}
                className="rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-3 space-y-2"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-emerald-300 font-semibold">
                    {rm.round}. Hafta · {formatDateTr(rm.date)}
                  </span>
                  <span className="rounded bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    MS · Yeni Bitti
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <ClubBadge clubId={rm.homeClubId} size="xs" />
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {rm.homeClubName}
                    </span>
                  </div>
                  <span className="tabular-nums rounded-lg bg-[#090D16] border border-emerald-500/40 px-2.5 py-1 text-xs font-black text-emerald-300">
                    {rm.homeScore} - {rm.awayScore}
                  </span>
                  <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {rm.awayClubName}
                    </span>
                    <ClubBadge clubId={rm.awayClubId} size="xs" />
                  </div>
                </div>
              </div>
            ))}

            {upcomingList.map((fx) => {
              const stateKey = (fx.state || '').trim().toLowerCase();
              const liveLabel = LIVE_STATE_LABELS[stateKey];
              const isLive = Boolean(liveLabel);
              return (
                <div
                  key={`up-${fx.id}`}
                  className={`rounded-xl border p-3 space-y-2 ${
                    isLive
                      ? 'border-rose-500/50 bg-rose-500/10'
                      : 'border-[#1F2937] bg-[#090D16]/75'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-semibold">
                      {fx.round}. Hafta · {formatDateTr(fx.date)} · {fx.kickoffTime}
                    </span>
                    {isLive ? (
                      <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 border border-rose-400/50 px-1.5 py-0.5 text-[10px] font-bold text-rose-300 animate-pulse">
                        <Radio className="w-3 h-3" />
                        {fx.clock ? `CANLI · ${fx.clock}'` : `CANLI · ${liveLabel}`}
                      </span>
                    ) : (
                      <span className="rounded bg-[#111827] border border-[#1F2937] px-1.5 py-0.5 text-[10px] font-semibold text-cyan-400">
                        Programda
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <ClubBadge clubId={fx.homeClubId} size="xs" />
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {fx.homeClubName}
                      </span>
                    </div>
                    <span
                      className={`tabular-nums rounded-lg border px-2.5 py-1 text-xs font-bold ${
                        isLive
                          ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                          : 'bg-[#111827] border-[#1F2937] text-slate-300'
                      }`}
                    >
                      {isLive ? `${fx.homeScore} - ${fx.awayScore}` : fx.kickoffTime}
                    </span>
                    <div className="flex items-center justify-end gap-2 min-w-0 flex-1 text-right">
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {fx.awayClubName}
                      </span>
                      <ClubBadge clubId={fx.awayClubId} size="xs" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleMatches.map((m) => {
          const goals = m.events.filter((e) => e.type === 'goal');
          const homeXg = m.stats.find((s) => s.key === 'expected_goals')?.homeValue ?? '-';
          const awayXg = m.stats.find((s) => s.key === 'expected_goals')?.awayValue ?? '-';

          return (
            <div
              key={m.id}
              className="relative group rounded-2xl border border-[#1F2937] bg-[#111827] p-4 space-y-3 hover:border-cyan-500/50 hover:bg-[#1E293B]/40 transition-all cursor-pointer"
            >
              <Link
                href={`/matches/${m.id}`}
                aria-label={`${m.homeClubName} - ${m.awayClubName}`}
                className="absolute inset-0 z-10 rounded-2xl"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="tabular-nums font-semibold text-cyan-400">
                  {m.round}. Hafta · {formatDateTr(m.date)} · {m.kickoffTime}
                </span>
                <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                  <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                  {m.venue}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 py-1">
                <div className="flex items-center gap-2.5 flex-1 min-w-0 group-hover:text-cyan-300 transition-colors">
                  <ClubBadge clubId={m.homeClubId} size="sm" />
                  <span className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 truncate">
                    {m.homeClubName}
                  </span>
                </div>

                <span className="tabular-nums shrink-0 rounded-xl bg-[#090D16] border border-[#1F2937] group-hover:border-cyan-400 px-3.5 py-1.5 text-base font-black text-cyan-300 transition-colors">
                  {m.homeScore} - {m.awayScore}
                </span>

                <div className="flex items-center justify-end gap-2.5 flex-1 min-w-0 text-right group-hover:text-cyan-300 transition-colors">
                  <span className="text-sm font-bold text-slate-100 group-hover:text-cyan-300 truncate">
                    {m.awayClubName}
                  </span>
                  <ClubBadge clubId={m.awayClubId} size="sm" />
                </div>
              </div>

              {/* Goal Scorers Strip */}
              {goals.length > 0 && (
                <div className="relative z-20 flex flex-wrap gap-1.5 text-[11px] text-slate-400 pt-1 border-t border-[#1F2937]/70">
                  {goals.map((g) => (
                    <span key={g.id} className="inline-flex items-center gap-1">
                      <span className="tabular-nums text-emerald-400 font-semibold">
                        {g.minute}&apos;
                      </span>
                      <Link
                        href={`/players/${g.playerId}`}
                        className="text-slate-200 hover:text-cyan-300"
                      >
                        {g.playerName}
                      </Link>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1F2937]/70 text-[11px]">
                <span className="tabular-nums text-slate-400">
                  xG: <strong className="text-cyan-300">{homeXg}</strong> –{' '}
                  <strong className="text-emerald-400">{awayXg}</strong>
                </span>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium ${
                      m.prematch.poissonCorrect
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {m.prematch.poissonCorrect ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <XCircle className="w-3 h-3" />
                    )}
                    Poisson
                  </span>

                  <span className="font-semibold text-cyan-400 group-hover:text-cyan-300">
                    Maç Detayı →
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
