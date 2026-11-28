import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchLiveTrains, parseRouteParams } from './_lib/viaggiatreno.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { from, to } = parseRouteParams(
    req.query.from,
    req.query.to,
    req.query.direction
  );

  try {
    const payload = await fetchLiveTrains(from, to);
    res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=40');
    return res.status(200).json(payload);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Upstream Viaggiatreno error';
    return res.status(502).json({
      error: 'LIVE_UNAVAILABLE',
      message,
    });
  }
}
