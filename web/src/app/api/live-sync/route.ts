import { NextResponse } from 'next/server';
import { runLiveTickIfDue } from '@/lib/turso-live';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const force = url.searchParams.get('force') === '1';
    const result = await runLiveTickIfDue(force);
    return NextResponse.json({
      ok: true,
      refreshed: result.refreshed,
      reason: result.reason,
      apiCalls: result.apiCalls,
      updatedAtTsi: result.snapshot.updatedAtTsi,
      activeFixtures: result.snapshot.liveAndUpcoming.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'live_sync_failed',
      },
      { status: 500 }
    );
  }
}
