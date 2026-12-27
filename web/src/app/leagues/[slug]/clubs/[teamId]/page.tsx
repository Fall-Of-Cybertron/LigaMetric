import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, CheckCircle2, Users } from 'lucide-react';
import { getLeagueBySlug } from '@/lib/leagues';
import { getLeagueClubsFromTurso } from '@/lib/turso-leagues';
import { formatDateTr, formatRating, getRatingBadgeClass } from '@/lib/format';
import { ClubBadge } from '@/components/common/ClubBadge';

export const revalidate = 300;

export default async function LeagueClubDetailPage({
  params,
}: {
  params: { slug: string; teamId: string };
}) {
  const { slug, teamId } = params;
  const league = getLeagueBySlug(slug);
  if (!league || league.primary) notFound();

  const clubsMap = await getLeagueClubsFromTurso(slug);
  const club = clubsMap?.[teamId];
  if (!club) notFound();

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

      {/* Club Header */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <ClubBadge clubId={club.teamId} size="lg" logoUrl={club.teamLogo} clubName={club.teamName} />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold uppercase tracking-wider text-cyan-400">
                  {league.name}
                </span>
                {club.rank > 0 && (
                  <span className="tabular-nums rounded-full bg-[#090D16] border border-[#1F2937] px-2.5 py-0.5 font-bold text-slate-200">
                    Lig #{club.rank} · {club.points} Puan
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50">{club.teamName}</h1>
              {club.form.length > 0 && (
                <div className="mt-2 flex items-center gap-1">
                  {club.form.map((f, idx) => (
                    <span
                      key={`f-${idx}`}
                      className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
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
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs shrink-0">
            <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3.5 py-2.5">
              <div className="text-[10px] text-slate-400">G / B / M</div>
              <div className="tabular-nums text-sm font-bold text-slate-100 mt-0.5">
                {club.won} / {club.drawn} / {club.lost}
              </div>
            </div>
            <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3.5 py-2.5">
              <div className="text-[10px] text-slate-400">Atılan / Yenen</div>
              <div className="tabular-nums text-sm font-bold text-emerald-400 mt-0.5">
                {club.goalsFor} : {club.goalsAgainst}
              </div>
            </div>
            <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3.5 py-2.5">
              <div className="text-[10px] text-slate-400">Kadro</div>
              <div className="tabular-nums text-sm font-bold text-cyan-300 mt-0.5">
                {club.squad.length} Oyuncu
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Squad Roster */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm sm:text-base font-bold text-slate-100">Sezon Kadrosu &amp; İstatistikler</h2>
          </div>
          <span className="text-[11px] text-slate-400 tabular-nums">{club.squad.length} Futbolcu</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#090D16]/85 text-[11px] uppercase text-slate-400 border-b border-[#1F2937]">
              <tr>
                <th className="px-4 py-2.5">#</th>
                <th className="px-3 py-2.5">Oyuncu</th>
                <th className="px-3 py-2.5">Mevki</th>
                <th className="px-2.5 py-2.5 text-center">Maç</th>
                <th className="px-2.5 py-2.5 text-right">Dk</th>
                <th className="px-2.5 py-2.5 text-center">Gol</th>
                <th className="px-2.5 py-2.5 text-center">Asist</th>
                <th className="px-2.5 py-2.5 text-center">Kart</th>
                <th className="px-4 py-2.5 text-right">Reyting</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937]/70">
              {club.squad.map((p) => (
                <tr key={p.playerId} className="hover:bg-[#1E293B]/60">
                  <td className="px-4 py-2.5 tabular-nums text-slate-500 font-bold">
                    {p.shirtNumber || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/leagues/${slug}/players/${encodeURIComponent(p.playerId)}`}
                      className="font-semibold text-slate-100 hover:text-cyan-300"
                    >
                      {p.fullName}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-slate-400">{p.positionMain}</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums text-slate-200">{p.gamesPlayed}</td>
                  <td className="px-2.5 py-2.5 text-right tabular-nums text-slate-400">{p.minutesPlayed}&apos;</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums font-semibold text-emerald-400">{p.goals}</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums font-semibold text-cyan-300">{p.assists}</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums text-amber-300">
                    {p.yellowCards}S · {p.redCards}K
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={`tabular-nums inline-block rounded border px-1.5 py-0.5 text-[11px] font-bold ${getRatingBadgeClass(p.avgRating)}`}>
                      {formatRating(p.avgRating)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Club Matches */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm sm:text-base font-bold text-slate-100">Oynanan Maçlar</h2>
          </div>
        </div>
        <div className="divide-y divide-[#1F2937]/70">
          {club.matches.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-[#1E293B]/50">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center shrink-0 ${
                  m.result === 'W' ? 'bg-emerald-500/20 text-emerald-300' : m.result === 'D' ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'
                }`}>
                  {m.result}
                </span>
                <span className="tabular-nums text-slate-400 shrink-0">
                  {m.round > 0 ? `${m.round}.H` : ''} · {formatDateTr(m.date)}
                </span>
                <span className="text-[10px] text-slate-500 shrink-0">{m.isHome ? 'Ev' : 'Dep'}</span>
                <ClubBadge clubId={m.opponentId} size="xs" logoUrl={m.opponentLogo} clubName={m.opponentName} />
                <Link href={`/leagues/${slug}/clubs/${m.opponentId}`} className="font-semibold text-slate-200 hover:text-cyan-300 truncate">
                  {m.opponentName}
                </Link>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {m.hasDetails && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                {m.hasDetails ? (
                  <Link
                    href={`/leagues/${slug}/matches/${m.id}`}
                    className="tabular-nums rounded-lg bg-[#090D16] border border-[#1F2937] hover:border-cyan-500/50 px-2.5 py-1 font-bold text-emerald-300"
                  >
                    {m.homeScore} - {m.awayScore}
                  </Link>
                ) : (
                  <span className="tabular-nums rounded-lg bg-[#090D16] border border-[#1F2937] px-2.5 py-1 font-bold text-slate-300">
                    {m.homeScore} - {m.awayScore}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
