import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  Clock,
  CloudSun,
  MapPin,
  UserCheck,
} from 'lucide-react';
import { getLeagueBySlug } from '@/lib/leagues';
import { getLeagueMatchFromTurso } from '@/lib/turso-leagues';
import { formatDateTr } from '@/lib/format';
import { ClubBadge } from '@/components/common/ClubBadge';
import { TacticalLineupPitch } from '@/components/match/TacticalLineupPitch';
import { MatchHighlightPlayer } from '@/components/match/MatchHighlightPlayer';
import { GoalTargetMatrix } from '@/components/match/GoalTargetMatrix';
import {
  MatchBoxScoreTable,
  MatchStatsBoard,
} from '@/components/match/MatchAnalyticsWidgets';

export const revalidate = 300;

export default async function LeagueMatchDetailPage({
  params,
}: {
  params: { slug: string; matchId: string };
}) {
  const { slug, matchId } = params;
  const league = getLeagueBySlug(slug);
  if (!league || league.primary) notFound();

  const match = await getLeagueMatchFromTurso(slug, matchId);
  if (!match) notFound();

  const homeGoals = match.events.filter((e) => e.type === 'goal' && e.clubId === match.homeClubId);
  const awayGoals = match.events.filter((e) => e.type === 'goal' && e.clubId === match.awayClubId);
  const clubPrefix = `/leagues/${slug}/clubs`;
  const playerPrefix = `/leagues/${slug}/players`;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/leagues/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{league.name} Genel Bakış</span>
        </Link>
      </div>

      {/* Match Scoreboard */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1F2937] text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-cyan-500/15 border border-cyan-500/35 px-2.5 py-0.5 font-bold text-cyan-300 tabular-nums">
              {league.name} · {match.round > 0 ? `${match.round}. Hafta` : match.season}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              {formatDateTr(match.date)} · {match.kickoffTime}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              {match.venue}
              {match.attendance > 0 && (
                <>
                  {' '}
                  (<span className="tabular-nums">{match.attendance.toLocaleString('tr-TR')}</span> seyirci)
                </>
              )}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-amber-400" />
              Hakem: {match.referee}
            </span>
            <span className="inline-flex items-center gap-1">
              <CloudSun className="w-3.5 h-3.5 text-sky-400" />
              {match.forecast}
            </span>
          </div>
        </div>

        <div className="py-6 grid grid-cols-1 sm:grid-cols-11 items-center gap-4">
          <div className="sm:col-span-4 flex flex-col items-center sm:items-end text-center sm:text-right gap-2">
            <Link
              href={`${clubPrefix}/${match.homeClubId}`}
              className="flex flex-col sm:flex-row items-center gap-3 group"
            >
              <span className="text-lg sm:text-2xl font-black text-slate-50 group-hover:text-cyan-300 transition-colors order-2 sm:order-1">
                {match.homeClubName}
              </span>
              <span className="order-1 sm:order-2">
                <ClubBadge clubId={match.homeClubId} size="lg" logoUrl={match.homeLogo} clubName={match.homeClubName} />
              </span>
            </Link>
            <div className="space-y-0.5 text-xs text-slate-300">
              {homeGoals.map((g) => (
                <div key={g.id} className="flex items-center justify-center sm:justify-end gap-1.5">
                  <Link href={`${playerPrefix}/${encodeURIComponent(g.playerId)}`} className="hover:text-cyan-300 font-medium">
                    {g.playerName}
                  </Link>
                  <span className="tabular-nums text-emerald-400 font-bold">{g.minute}&apos;</span>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-3 flex flex-col items-center justify-center">
            <div className="tabular-nums rounded-2xl border border-cyan-500/40 bg-[#090D16] px-6 py-3 text-3xl sm:text-4xl font-black text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.18)]">
              {match.homeScore} - {match.awayScore}
            </div>
            <div className="mt-2 tabular-nums text-xs text-slate-400">
              İlk Yarı: <strong className="text-slate-200">{match.halfTimeScore}</strong> · Maç Sonu
            </div>
          </div>

          <div className="sm:col-span-4 flex flex-col items-center sm:items-start text-center sm:text-left gap-2">
            <Link
              href={`${clubPrefix}/${match.awayClubId}`}
              className="flex flex-col sm:flex-row items-center gap-3 group"
            >
              <ClubBadge clubId={match.awayClubId} size="lg" logoUrl={match.awayLogo} clubName={match.awayClubName} />
              <span className="text-lg sm:text-2xl font-black text-slate-50 group-hover:text-cyan-300 transition-colors">
                {match.awayClubName}
              </span>
            </Link>
            <div className="space-y-0.5 text-xs text-slate-300">
              {awayGoals.map((g) => (
                <div key={g.id} className="flex items-center justify-center sm:justify-start gap-1.5">
                  <span className="tabular-nums text-emerald-400 font-bold">{g.minute}&apos;</span>
                  <Link href={`${playerPrefix}/${encodeURIComponent(g.playerId)}`} className="hover:text-cyan-300 font-medium">
                    {g.playerName}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Match Highlights */}
      {match.highlightEmbedUrl && (
        <MatchHighlightPlayer
          highlightEmbedUrl={match.highlightEmbedUrl}
          highlightClips={match.highlightClips}
          homeClubId={match.homeClubId}
          homeClubName={match.homeClubName}
          awayClubId={match.awayClubId}
          awayClubName={match.awayClubName}
          round={match.round}
          clubHrefPrefix={clubPrefix}
        />
      )}

      {/* 2D Tactical Lineup Pitch */}
      {(match.initialLineup.home.length > 0 || match.initialLineup.away.length > 0) && (
        <TacticalLineupPitch
          lineup={match.initialLineup}
          homeClubId={match.homeClubId}
          homeClubName={match.homeClubName}
          awayClubId={match.awayClubId}
          awayClubName={match.awayClubName}
          homeLogo={match.homeLogo}
          awayLogo={match.awayLogo}
          clubHrefPrefix={clubPrefix}
          playerHrefPrefix={playerPrefix}
        />
      )}

      {/* 40 Match Statistics */}
      <MatchStatsBoard
        stats={match.stats}
        homeClubName={match.homeClubName}
        awayClubName={match.awayClubName}
      />

      {/* Goal Target Matrix (when shots exist) */}
      {match.shots.length > 0 && (
        <GoalTargetMatrix
          shots={match.shots}
          homeClubId={match.homeClubId}
          homeClubName={match.homeClubName}
          awayClubId={match.awayClubId}
          awayClubName={match.awayClubName}
          playerHrefPrefix={playerPrefix}
        />
      )}

      {/* Player Ratings & BoxScore */}
      {match.boxScore.length > 0 && (
        <MatchBoxScoreTable
          boxScore={match.boxScore}
          homeClubId={match.homeClubId}
          homeClubName={match.homeClubName}
          awayClubId={match.awayClubId}
          awayClubName={match.awayClubName}
          homeLogo={match.homeLogo}
          awayLogo={match.awayLogo}
          clubHrefPrefix={clubPrefix}
          playerHrefPrefix={playerPrefix}
        />
      )}

      {/* Minute-by-Minute Events */}
      {match.events.length > 0 && (
        <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                Dakika Bazlı Maç Olayları
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 tabular-nums">{match.events.length} Olay</span>
          </div>
          <div className="divide-y divide-[#1F2937]/70">
            {match.events.map((ev) => {
              const isHome = ev.clubId === match.homeClubId;
              return (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-[#1E293B]/50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="tabular-nums w-10 text-center rounded bg-[#090D16] border border-[#1F2937] px-1.5 py-0.5 text-[11px] font-bold text-cyan-300 shrink-0">
                      {ev.minute}
                      {ev.addedTime ? `+${ev.addedTime}` : ''}&apos;
                    </span>
                    <span className="shrink-0">
                      {ev.type === 'goal'
                        ? '⚽'
                        : ev.type === 'yellow_card'
                          ? '🟨'
                          : ev.type === 'red_card'
                            ? '🟥'
                            : '🔄'}
                    </span>
                    <ClubBadge
                      clubId={ev.clubId}
                      size="xs"
                      logoUrl={isHome ? match.homeLogo : match.awayLogo}
                      clubName={isHome ? match.homeClubName : match.awayClubName}
                    />
                    <Link
                      href={`${playerPrefix}/${encodeURIComponent(ev.playerId)}`}
                      className="font-semibold text-slate-100 hover:text-cyan-300 truncate"
                    >
                      {ev.description || ev.playerName}
                    </Link>
                  </div>
                  {ev.secondaryPlayerName && ev.type === 'goal' && (
                    <span className="text-[11px] text-cyan-300 shrink-0">
                      Asist: {ev.secondaryPlayerName}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
