// Lightweight keep-alive endpoint. An external uptime pinger hits this every few
// minutes to keep the serverless function warm (avoids cold-start lag on the free
// tier). Intentionally does no DB work so it's fast and cheap.
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ ok: true, at: new Date().toISOString() });
}
