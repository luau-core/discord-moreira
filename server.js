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
  1: 'ALEJANDROVS123',
  2: '290813123',
  3: 'andrea...'
};

const loginAttempts = {}; 
const LOCKOUT_TIME = 30 * 60 * 1000;
const MAX_ATTEMPTS = 4;

app.post('/api/dashboard/auth', (req, res) => {
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const { step, password } = req.body;

  if (loginAttempts[ip] && loginAttempts[ip].lockedUntil > Date.now()) {
    const remaining = Math.ceil((loginAttempts[ip].lockedUntil - Date.now()) / 60000);
    return res.status(403).json({ success: false, error: `Bloqueado por ${remaining} minutos.` });
  }

  if (PASSWORDS[step] === password) {
    if (loginAttempts[ip]) loginAttempts[ip].attempts = 0;
    return res.json({ success: true });
  } else {
    if (!loginAttempts[ip]) loginAttempts[ip] = { attempts: 0, lockedUntil: 0 };
    loginAttempts[ip].attempts++;

    if (loginAttempts[ip].attempts >= MAX_ATTEMPTS) {
      loginAttempts[ip].lockedUntil = Date.now() + LOCKOUT_TIME;
      return res.status(403).json({ success: false, error: 'Has fallado 4 veces. Bloqueado por 30 minutos.' });
    }
    return res.status(401).json({ success: false, error: `Contraseña incorrecta. Intento ${loginAttempts[ip].attempts}/4.` });
  }
});

const validateAdmin = (req, res, next) => {
  const pass = req.headers['x-auth-pass'];
  if (pass === PASSWORDS[3]) return next();
  return res.status(401).json({ error: 'No autorizado' });
};

app.get('/api/dashboard/links', validateAdmin, (req, res) => {
  res.json(getLinks());
});

app.post('/api/dashboard/update
