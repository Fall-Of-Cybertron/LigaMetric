import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Activity, ArrowLeft, ArrowLeftRight } from 'lucide-react';
import { getLeagueBySlug } from '@/lib/leagues';
import { getLeaguePlayersFromTurso } from '@/lib/turso-leagues';
import {
  formatDateTr,
  formatMarketValue,
  formatRating,
  getInjuryRiskBadgeClass,
  getRatingBadgeClass,
} from '@/lib/format';
import { ClubBadge } from '@/components/common/ClubBadge';
import { PlayerAvatar } from '@/components/common/PlayerAvatar';

export const revalidate = 300;

export default async function LeaguePlayerDetailPage({
  params,
}: {
  params: { slug: string; playerId: string };
}) {
  const { slug, playerId } = params;
  const decodedId = decodeURIComponent(playerId);
  const league = getLeagueBySlug(slug);
  if (!league || league.primary) notFound();

  const playersMap = await getLeaguePlayersFromTurso(slug);
  const player = playersMap?.[decodedId] || playersMap?.[playerId];
  if (!player) notFound();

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

      {/* Player Header */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {player.photoUrl ? (
                <PlayerAvatar
                  photoUrl={player.photoUrl}
                  name={player.fullName}
                  shirtNumber={player.shirtNumber}
                  size="xl"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl border border-cyan-500/40 bg-[#090D16] flex items-center justify-center p-2 shrink-0">
                  {player.teamLogo ? (
                    <img src={player.teamLogo} alt={player.teamName} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-xl font-black text-cyan-300 tabular-nums">
                      {player.shirtNumber || '—'}
                    </span>
                  )}
                </div>
              )}
              {player.shirtNumber > 0 && (
                <span className="tabular-nums absolute -top-2 -left-2 rounded-lg border border-cyan-500/40 bg-[#090D16] px-1.5 py-0.5 text-[10px] font-black text-cyan-300 shadow">
                  #{player.shirtNumber}
                </span>
              )}
              <span
                className={`tabular-nums absolute -bottom-2 -right-2 rounded-lg border px-1.5 py-0.5 text-xs font-bold ${getRatingBadgeClass(
                  player.avgRating
                )}`}
              >
                {formatRating(player.avgRating)}
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-cyan-400">{player.positionMain}</span>
                <span className="text-slate-600">·</span>
                <Link
                  href={`/leagues/${slug}/clubs/${player.teamId}`}
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-cyan-300 font-semibold"
                >
                  <ClubBadge clubId={player.teamId} size="xs" logoUrl={player.teamLogo} clubName={player.teamName} />
                  <span>{player.teamName}</span>
                </Link>
                {player.injuryRisk && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getInjuryRiskBadgeClass(
                      player.injuryRisk
                    )}`}
                  >
                    Risk: {player.injuryRisk}
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50">{player.fullName}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300">
                <span className="text-slate-400">
                  {league.name} · {league.season}/27 Sezon Performans Özeti
                </span>
                {player.citizenship && (
                  <span className="rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-0.5">
                    {player.citizenship}
                  </span>
                )}
                {player.age && player.age > 0 ? (
                  <span className="tabular-nums rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-0.5">
                    {player.age} yaş
                  </span>
                ) : null}
                {player.height && player.height > 0 ? (
                  <span className="tabular-nums rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-0.5">
                    {player.height} cm
                  </span>
                ) : null}
                {player.foot && (
                  <span className="rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-0.5">
                    {player.foot}
                  </span>
                )}
                {player.contractExpiry && player.contractExpiry !== '—' && (
                  <span className="tabular-nums rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-0.5">
                    Sözleşme: {formatDateTr(player.contractExpiry)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2 shrink-0">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-2 text-center">
                <div className="text-[10px] text-slate-400">Maç</div>
                <div className="tabular-nums text-base font-bold text-slate-100">{player.gamesPlayed}</div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-2 text-center">
                <div className="text-[10px] text-slate-400">Dakika</div>
                <div className="tabular-nums text-base font-bold text-slate-200">{player.minutesPlayed}&apos;</div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-2 text-center">
                <div className="text-[10px] text-slate-400">Gol</div>
                <div className="tabular-nums text-base font-bold text-emerald-400">{player.goals}</div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-2 text-center">
                <div className="text-[10px] text-slate-400">Asist</div>
                <div className="tabular-nums text-base font-bold text-cyan-300">{player.assists}</div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-2 text-center">
                <div className="text-[10px] text-slate-400">Sarı</div>
                <div className="tabular-nums text-base font-bold text-amber-300">{player.yellowCards}</div>
              </div>
              <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-2 text-center">
                <div className="text-[10px] text-slate-400">Kırmızı</div>
                <div className="tabular-nums text-base font-bold text-rose-400">{player.redCards}</div>
              </div>
            </div>
            {(player.currentMarketValueEur ||
              player.peakMarketValueEur ||
              typeof player.xG === 'number' ||
              typeof player.xA === 'number') && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {player.currentMarketValueEur && player.currentMarketValueEur > 0 ? (
                  <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-1.5 text-center">
                    <div className="text-[10px] text-slate-400">Güncel Değer</div>
                    <div className="tabular-nums text-sm font-bold text-emerald-400">
                      {formatMarketValue(player.currentMarketValueEur)}
                    </div>
                  </div>
                ) : null}
                {player.peakMarketValueEur && player.peakMarketValueEur > 0 ? (
                  <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-1.5 text-center">
                    <div className="text-[10px] text-slate-400">Zirve Değer</div>
                    <div className="tabular-nums text-sm font-bold text-slate-200">
                      {formatMarketValue(player.peakMarketValueEur)}
                    </div>
                  </div>
                ) : null}
                {typeof player.xG === 'number' ? (
                  <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-1.5 text-center">
                    <div className="text-[10px] text-slate-400">Toplam xG</div>
                    <div className="tabular-nums text-sm font-bold text-rose-300">
                      {player.xG.toFixed(2)}
                    </div>
                  </div>
                ) : null}
                {typeof player.xA === 'number' ? (
                  <div className="rounded-xl border border-[#1F2937] bg-[#090D16] px-3 py-1.5 text-center">
                    <div className="text-[10px] text-slate-400">Toplam xA</div>
                    <div className="tabular-nums text-sm font-bold text-cyan-300">
                      {player.xA.toFixed(2)}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Match-by-Match Log */}
      <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm sm:text-base font-bold text-slate-100">Maç Bazlı Performans Günlüğü</h2>
          </div>
          <span className="text-[11px] text-slate-400 tabular-nums">{player.matchLog.length} Maç</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#090D16]/85 text-[11px] uppercase text-slate-400 border-b border-[#1F2937]">
              <tr>
                <th className="px-4 py-2.5">Hafta / Tarih</th>
                <th className="px-3 py-2.5">Rakip</th>
                <th className="px-3 py-2.5 text-center">Skor</th>
                <th className="px-2.5 py-2.5 text-center">Dk</th>
                <th className="px-2.5 py-2.5 text-center">Gol</th>
                <th className="px-2.5 py-2.5 text-center">Asist</th>
                <th className="px-2.5 py-2.5 text-center">Kart</th>
                <th className="px-4 py-2.5 text-right">Reyting</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937]/70">
              {player.matchLog.map((ml) => (
                <tr key={ml.matchId} className="hover:bg-[#1E293B]/60">
                  <td className="px-4 py-2.5 tabular-nums text-slate-400 whitespace-nowrap">
                    {ml.round > 0 ? `${ml.round}. Hafta · ` : ''}
                    {formatDateTr(ml.date)}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/leagues/${slug}/clubs/${ml.opponentId}`}
                      className="inline-flex items-center gap-2 font-semibold text-slate-200 hover:text-cyan-300"
                    >
                      <ClubBadge clubId={ml.opponentId} size="xs" logoUrl={ml.opponentLogo} clubName={ml.opponentName} />
                      <span>{ml.opponentName}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Link
                      href={`/leagues/${slug}/matches/${ml.matchId}`}
                      className="tabular-nums rounded bg-[#090D16] border border-[#1F2937] hover:border-cyan-500/50 px-2 py-0.5 font-bold text-emerald-300"
                    >
                      {ml.score}
                    </Link>
                  </td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums text-slate-300">{ml.minutesPlayed}&apos;</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums font-semibold text-emerald-400">{ml.goals}</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums font-semibold text-cyan-300">{ml.assists}</td>
                  <td className="px-2.5 py-2.5 text-center tabular-nums text-amber-300">
                    {ml.yellowCards > 0 ? `${ml.yellowCards}S` : ''}
                    {ml.yellowCards > 0 && ml.redCards > 0 ? ' ' : ''}
                    {ml.redCards > 0 ? `${ml.redCards}K` : ''}
                    {ml.yellowCards === 0 && ml.redCards === 0 ? '—' : ''}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={`tabular-nums inline-block rounded border px-1.5 py-0.5 text-[11px] font-bold ${getRatingBadgeClass(ml.matchRating)}`}>
                      {formatRating(ml.matchRating)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transfer History */}
      {player.transfers && player.transfers.length > 0 && (
        <section className="rounded-2xl border border-[#1F2937] bg-[#111827] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F2937]">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm sm:text-base font-bold text-slate-100">Transfer Geçmişi</h2>
            </div>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {player.transfers.length} Kayıt
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#090D16]/85 text-[11px] uppercase text-slate-400 border-b border-[#1F2937]">
                <tr>
                  <th className="px-4 py-2.5">Sezon</th>
                  <th className="px-3 py-2.5">Tarih</th>
                  <th className="px-3 py-2.5">Eski Kulüp</th>
                  <th className="px-3 py-2.5">Yeni Kulüp</th>
                  <th className="px-3 py-2.5">Tür</th>
                  <th className="px-4 py-2.5 text-right">Bonservis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2937]/70">
                {player.transfers.map((tr, idx) => (
                  <tr key={`${tr.transferDate}-${idx}`} className="hover:bg-[#1E293B]/60">
                    <td className="px-4 py-2.5 tabular-nums text-slate-300 whitespace-nowrap">
                      {tr.season}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums text-slate-400 whitespace-nowrap">
                      {formatDateTr(tr.transferDate)}
                    </td>
                    <td className="px-3 py-2.5 text-slate-300">{tr.from}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-100">{tr.to}</td>
                    <td className="px-3 py-2.5 text-slate-400">{tr.type}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-bold text-emerald-400 whitespace-nowrap">
                      {tr.feeEur && tr.feeEur > 0 ? formatMarketValue(tr.feeEur) : tr.fee}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
