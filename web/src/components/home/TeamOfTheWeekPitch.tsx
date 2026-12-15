'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award } from 'lucide-react';
import {
  getCompletedRoundsForTotw,
  getDefaultTotwRound,
  getTeamOfTheWeek,
} from '@/lib/data';
import { formatRating, getRatingBadgeClass } from '@/lib/format';
import { PlayerAvatar } from '@/components/common/PlayerAvatar';

export function TeamOfTheWeekPitch() {
  const completedRounds = useMemo(() => getCompletedRoundsForTotw(), []);
  const defaultRound = useMemo(() => getDefaultTotwRound(), []);
  const [selected, setSelected] = useState<number | 'SEASON'>(defaultRound);

  const { gk, df, mf, fw } = useMemo(() => getTeamOfTheWeek(selected), [selected]);
  const lines = [fw, mf, df, gk];

  return (
    <section className="lg:col-span-6 rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#1F2937]">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-slate-100">
            {selected === 'SEASON'
              ? "Sezonun Altın 11'i (4-3-3)"
              : `${selected}. Haftanın Altın 11'i (4-3-3)`}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="totw-round-select" className="sr-only">
            Hafta Seçimi
          </label>
          <select
            id="totw-round-select"
            value={selected === 'SEASON' ? 'SEASON' : String(selected)}
            onChange={(e) => {
              const v = e.target.value;
              setSelected(v === 'SEASON' ? 'SEASON' : Number(v));
            }}
            data-no-i18n="true"
            className="rounded-lg border border-[#1F2937] bg-[#090D16] px-2.5 py-1 text-[11px] font-semibold text-emerald-300 focus:border-cyan-500/60 focus:outline-none cursor-pointer"
          >
            {completedRounds.map((r) => (
              <option key={r} value={String(r)}>
                {r}. Hafta
              </option>
            ))}
            <option value="SEASON">Sezonun 11&apos;i</option>
          </select>
        </div>
      </div>

      <div
        className="relative flex-1 p-4 flex flex-col justify-between gap-3 min-h-[380px]"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(16,185,129,0.14), rgba(9,13,22,0.96) 75%)',
        }}
      >
        {/* Subtle Pitch Lines */}
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-emerald-500/20">
          <div className="absolute top-1/2 left-0 right-0 border-t border-emerald-500/15" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-emerald-500/15" />
        </div>

        {lines.map((line, lineIdx) => (
          <div
            key={`totw-line-${lineIdx}`}
            className="relative z-10 flex items-center justify-around gap-1.5 sm:gap-2"
          >
            {line.map((slot) => {
              const { player, weekRating, weekGoals, weekAssists, matchId, opponentName, scoreLabel } =
                slot;
              return (
                <div
                  key={`${selected}-${player.id}`}
                  className="flex flex-col items-center text-center max-w-[96px] group"
                >
                  <Link
                    href={`/players/${player.id}`}
                    className="relative flex items-center justify-center w-11 h-11 rounded-full bg-[#111827] border-2 border-cyan-500/50 group-hover:border-cyan-300 shadow-lg transition-all"
                  >
                    <PlayerAvatar
                      photoUrl={player.photoUrl}
                      name={player.fullName}
                      shirtNumber={player.shirtNumber}
                      size="md"
                      rounded="full"
                      className="border-0 bg-transparent"
                    />
                    {player.photoUrl && (
                      <span className="tabular-nums absolute -bottom-1 -left-1.5 z-20 rounded bg-[#090D16] border border-[#1F2937] px-1 text-[9px] font-bold text-slate-200 leading-tight shadow">
                        {player.shirtNumber}
                      </span>
                    )}
                    <span
                      className={`tabular-nums absolute -top-2 -right-2 z-20 rounded-md border px-1 py-0.5 text-[10px] font-bold leading-none shadow ${getRatingBadgeClass(
                        weekRating
                      )}`}
                    >
                      {formatRating(weekRating)}
                    </span>
                    {(weekGoals > 0 || weekAssists > 0) && selected !== 'SEASON' && (
                      <span className="tabular-nums absolute -bottom-1 -right-2 z-20 rounded bg-emerald-500/90 border border-emerald-300/60 px-1 text-[8.5px] font-black text-[#090D16] leading-tight shadow">
                        {weekGoals > 0 ? `${weekGoals}G` : ''}
                        {weekGoals > 0 && weekAssists > 0 ? ' ' : ''}
                        {weekAssists > 0 ? `${weekAssists}A` : ''}
                      </span>
                    )}
                  </Link>
                  <Link
                    href={`/players/${player.id}`}
                    className="mt-1 text-[11px] font-semibold text-slate-100 hover:text-cyan-300 truncate max-w-[92px]"
                  >
                    {player.name}
                  </Link>
                  {matchId && opponentName && scoreLabel ? (
                    <Link
                      href={`/matches/${matchId}`}
                      title={`${player.clubName} vs ${opponentName} (${scoreLabel})`}
                      className="text-[9.5px] text-slate-400 hover:text-emerald-300 truncate max-w-[92px]"
                    >
                      {player.clubName} ({scoreLabel})
                    </Link>
                  ) : (
                    <Link
                      href={`/clubs/${player.clubId}`}
                      className="text-[10px] text-slate-400 hover:text-emerald-300 truncate max-w-[92px]"
                    >
                      {player.clubName}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
