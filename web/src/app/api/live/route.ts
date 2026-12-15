import { NextResponse } from 'next/server';
import { getOrRefreshLiveSnapshot } from '@/lib/turso-live';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { snapshot, refreshed, reason } = await getOrRefreshLiveSnapshot();
    return NextResponse.json(
      {
        ok: true,
        refreshed,
        reason,
        data: snapshot,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'live_fetch_failed',
      },
      { status: 500 }
    );
  }
}
