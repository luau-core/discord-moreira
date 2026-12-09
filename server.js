import express from 'express';
import axios from 'axios';
import cors from 'cors';
import fs from 'fs';
import path from 'path';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const DB_FILE = path.join('/tmp', 'links.json');
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({}));
const getLinks = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
const saveLinks = (links) => fs.writeFileSync(DB_FILE, JSON.stringify(links));

const DEFAULT_WEBHOOK = 'https://discord.com/api/webhooks/1561521253607538719/wtBndjFbTxjEEoZWUk23md47UMZ8BF_gSF78VXxMK9qDB6Qe2ZBxAJB-Rgq-tvWDZgVS';

// === SEGURIDAD DEL DASHBOARD ===
const PASSWORDS = {
  1: '290813123',
  2: '190813123',
  3: 'valtrix.py'
};

// Almacén de intentos por IP (En memoria)
const loginAttempts = {}; 
const LOCKOUT_TIME = 30 * 60 * 1000; // 30 minutos en milisegundos
const MAX_ATTEMPTS = 4;

app.post('/api/dashboard/auth', (req, res) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const { step, password } = req.body;

  // Verificar si está bloqueado
  if (loginAttempts[ip] && loginAttempts[ip].lockedUntil > Date.now()) {
    const remaining = Math.ceil((loginAttempts[ip].lockedUntil - Date.now()) / 60000);
    return res.status(403).json({ success: false, error: `Demasiados intentos. Bloqueado por ${remaining} minutos.` });
  }

  // Verificar contraseña del paso actual
  if (PASSWORDS[step] === password) {
    // Si es correcta, resetear intentos para esa IP (opcional) o mantener
    if (loginAttempts[ip]) loginAttempts[ip].attempts = 0;
    return res.json({ success: true });
  } else {
    // Fallo de contraseña
    if (!loginAttempts[ip]) loginAttempts[ip] = { attempts: 0, lockedUntil: 0 };
    loginAttempts[ip].attempts++;

    if (loginAttempts[ip].attempts >= MAX_ATTEMPTS) {
      loginAttempts[ip].lockedUntil = Date.now() + LOCKOUT_TIME;
      return res.status(403).json({ success: false, error: 'Has fallado 4 veces. Bloqueado por 30 minutos.' });
    }

    return res.status(401).json({ success: false, error: `Contraseña incorrecta. Intento ${loginAttempts[ip].attempts}/4.` });
  }
});

// Middleware para verificar la sesión (usando un token secreto simple)
// Para simplificar, el frontend enviará la contraseña 3 como validación en cada request
const validateAdmin = (req, res, next) => {
  const pass = req.headers['x-auth-pass'];
  if (pass === PASSWORDS[3]) return next();
  return res.status(401).json({ error: 'No autorizado' });
};

app.get('/api/dashboard/links', validateAdmin, (req, res) => {
  const links = getLinks();
  res.json(links);
});

app.post('/api/dashboard/update', validateAdmin, (req, res) => {
  const { slug, newSlug, newTitle } = req.body;
  const links = getLinks();
  
  if (!links[slug]) return res.status(404).json({ error: 'Link no existe' });
  
  if (newSlug && newSlug !== slug) {
    const safeSlug = newSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    if (links[safeSlug]) return res.status(400).json({ error: 'El nuevo nombre ya está en uso' });
    links[safeSlug] = { ...links[slug], title: newTitle || links[slug].title };
    delete links[slug];
  } else {
    links[slug].title = newTitle;
  }
  
  saveLinks(links);
  res.json({ success: true });
});

app.post('/api/dashboard/delete', validateAdmin, (req, res) => {
  const { slug } = req.body;
  const links = getLinks();
  if (links[slug]) delete links[slug];
  saveLinks(links);
  res.json({ success: true });
});

// === GENERADOR DE LINKS ===
app.post('/api/create', async (req, res) => {
  const { webhook, customSlug, customTitle } = req.body;
  if (!webhook || !customSlug) return res.status(400).json({ error: 'Faltan datos' });

  const slug = customSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
  const links = getLinks();
  if (links[slug]) return res.status(400).json({ error: 'Este nombre de link ya está en uso.' });

  links[slug] = { 
    webhook, 
    title: customTitle || 'BYPASS VALTRIX 🎀',
    createdAt: new Date().toISOString(),
    emailUsed: 'Ninguno aún',
    status: 'Activo'
  };
  saveLinks(links);

  const generatedUrl = `https://${req.headers.host}/p/${slug}`;
  
  try {
    await axios.post(webhook, {
      username: 'BYPASS VALTRIX 🎀',
      embeds: [{
        title: '✅ ¡Bypass Generado Correctamente!',
        color: 0xFFB6C1,
        description: `**Link:** \`${generatedUrl}\`\n**Título:** ${customTitle || 'BYPASS VALTRIX 🎀'}`,
        timestamp: new Date().toISOString()
      }]
    });
  } catch (e) {}

  return res.json({ success: true, id: slug });
});

// === BYPASS BLINDADO ===
app.post('/api/bypass', async (req, res) => {
  // ... (El código del bypass se mantiene igual que en el mensaje anterior)
  // (Asegúrate de incluir la lógica de reintentos y la validación de "None")
  // ... (Omitido por brevedad, usa el mismo del mensaje anterior)
});

app.get('/p/:id', (req, res) => { res.sendFile(path.join(process.cwd(), 'public', 'bypass.html')); });
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor en puerto ${PORT}`));
