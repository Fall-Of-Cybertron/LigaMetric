'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Award } from 'lucide-react';
import type { MultiLeagueTotwData } from '@/lib/turso-leagues';
import { formatRating, getRatingBadgeClass } from '@/lib/format';
import { PlayerAvatar } from '@/components/common/PlayerAvatar';
import { AssistBootIcon, GoalBallIcon } from '@/components/match/TacticalLineupPitch';

interface MultiLeagueTotwPitchProps {
  slug: string;
  totwByRound: Record<string, MultiLeagueTotwData>;
}

export function MultiLeagueTotwPitch({ slug, totwByRound }: MultiLeagueTotwPitchProps) {
  const numericRounds = useMemo(
    () =>
      Object.keys(totwByRound)
        .filter((k) => k !== 'SEASON' && /^\d+$/.test(k))
        .map(Number)
        .sort((a, b) => b - a),
    [totwByRound]
  );

  const hasSeason = Boolean(totwByRound.SEASON);
  const defaultKey = numericRounds.length > 0 ? String(numericRounds[0]) : hasSeason ? 'SEASON' : '';
  const [selectedKey, setSelectedKey] = useState<string>(defaultKey);

  const active = totwByRound[selectedKey] || (defaultKey ? totwByRound[defaultKey] : null);
  if (!active) return null;

  const lines = [active.fw, active.mf, active.df, active.gk];
  const isSeason = selectedKey === 'SEASON';

  return (
    <section className="lg:col-span-6 rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#1F2937]">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-slate-100">
            {isSeason
              ? `Sezonun Altın 11'i (${active.formation})`
              : `${selectedKey}. Haftanın Altın 11'i (${active.formation})`}
          </h2>
        </div>

        <select
          value={selectedKey}
          onChange={(e) => setSelectedKey(e.target.value)}
          aria-label="Hafta Seçimi"
          data-no-i18n="true"
          className="rounded-lg border border-[#1F2937] bg-[#090D16] px-2.5 py-1 text-[11px] font-semibold text-emerald-300 focus:border-cyan-500/60 focus:outline-none cursor-pointer"
        >
          {numericRounds.map((r) => (
            <option key={r} value={String(r)}>
              {r}. Hafta
            </option>
          ))}
          {hasSeason && <option value="SEASON">Sezonun 11&apos;i</option>}
        </select>
      </div>

      <div
        className="relative flex-1 p-4 flex flex-col justify-between gap-3 min-h-[380px]"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(16,185,129,0.14), rgba(9,13,22,0.96) 75%)',
        }}
      >
        <div className="pointer-events-none absolute inset-3 rounded-xl border border-emerald-500/20">
          <div className="absolute top-1/2 left-0 right-0 border-t border-emerald-500/15" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-emerald-500/15" />
        </div>

        {lines.map((line, lineIdx) => {
          const dense = line.length >= 5;
          const cardW = dense ? 'max-w-[74px] sm:max-w-[84px]' : 'max-w-[96px]';
          const textW = dense ? 'max-w-[70px] sm:max-w-[80px]' : 'max-w-[92px]';
          return (
            <div
              key={`ml-totw-${lineIdx}`}
              className="relative z-10 flex items-center justify-around gap-1 sm:gap-2"
            >
              {line.map((slot) => (
                <div
                  key={`${selectedKey}-${slot.playerId}`}
                  className={`flex flex-col items-center text-center ${cardW} group`}
                >
                  <Link
                    href={`/leagues/${slug}/players/${encodeURIComponent(slot.playerId)}`}
                    title={`${slot.name} · ${slot.positionMain}`}
                    className={`relative flex items-center justify-center w-11 h-11 rounded-full bg-[#111827] border-2 border-cyan-500/50 group-hover:border-cyan-300 shadow-lg transition-all ${
                      slot.photoUrl ? '' : 'p-1.5'
                    }`}
                  >
                    {slot.photoUrl ? (
                      <PlayerAvatar
                        photoUrl={slot.photoUrl}
                        name={slot.name}
                        shirtNumber={slot.shirtNumber}
                        rounded="full"
                      />
                    ) : slot.teamLogo ? (
                      <img
                        src={slot.teamLogo}
                        alt={slot.teamName}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-xs font-black text-slate-200 tabular-nums">
                        {slot.shirtNumber || '—'}
                      </span>
                    )}
                    {slot.shirtNumber > 0 && (
                      <span className="tabular-nums absolute -bottom-1 -left-1.5 z-20 rounded bg-[#090D16] border border-[#1F2937] px-1 text-[9px] font-bold text-slate-200 leading-tight shadow">
                        {slot.shirtNumber}
                      </span>
                    )}
                    <span
                      className={`tabular-nums absolute -top-2 -right-2 z-20 rounded-md border px-1 py-0.5 text-[10px] font-bold leading-none shadow ${getRatingBadgeClass(
                        slot.weekRating
                      )}`}
                    >
                      {formatRating(slot.weekRating)}
                    </span>
                    {!isSeason && (slot.weekGoals > 0 || slot.weekAssists > 0) && (
                      <div className="absolute -bottom-1.5 -right-2 z-20 flex items-center gap-0.5">
                        {slot.weekGoals > 0 && (
                          <span
                            title={`${slot.weekGoals} Gol`}
                            className="tabular-nums inline-flex items-center gap-0.5 rounded-full bg-[#090D16]/95 border border-emerald-400/60 text-emerald-300 px-1.5 py-0.5 text-[9px] font-bold leading-none shadow-md"
                          >
                            <GoalBallIcon />
                            {slot.weekGoals > 1 && <span>{slot.weekGoals}</span>}
                          </span>
                        )}
                        {slot.weekAssists > 0 && (
                          <span
                            title={`${slot.weekAssists} Asist`}
                            className="tabular-nums inline-flex items-center gap-0.5 rounded-full bg-[#090D16]/95 border border-cyan-400/60 text-cyan-300 px-1.5 py-0.5 text-[9px] font-bold leading-none shadow-md"
                          >
                            <AssistBootIcon />
                            {slot.weekAssists > 1 && <span>{slot.weekAssists}</span>}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>

                  <Link
                    href={`/leagues/${slug}/players/${encodeURIComponent(slot.playerId)}`}
                    className={`mt-1 text-[11px] font-semibold text-slate-100 hover:text-cyan-300 truncate ${textW}`}
                  >
                    {slot.name}
                  </Link>

                  {slot.matchId && slot.scoreLabel ? (
                    <Link
                      href={`/leagues/${slug}/matches/${slot.matchId}`}
                      className={`text-[9.5px] text-slate-400 hover:text-emerald-300 truncate ${textW}`}
                    >
                      {slot.teamName} ({slot.scoreLabel})
                    </Link>
                  ) : (
                    <Link
                      href={`/leagues/${slug}/clubs/${slot.teamId}`}
                      className={`text-[10px] text-slate-400 hover:text-emerald-300 truncate ${textW}`}
                    >
                      {slot.teamName}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
