
import 'dotenv/config';
import express from 'express';
import fetch from 'node-fetch';

const app = express();
app.use(express.json({ limit: '1mb' }));

const {
  PORT = 3000,
  VERIFY_TOKEN = 'whamiverify',
  WHATSAPP_TOKEN,
  PHONE_NUMBER_ID
} = process.env;

if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
  console.error('❌ Manque WHATSAPP_TOKEN ou PHONE_NUMBER_ID dans .env');
}

const WA_URL = `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`;
const clean = (s='') => s.replace(/\s+/g,' ').trim();
const code = (s) => `\`${s}\``;

async function sendText(to, body) {
  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body }
  };
  const res = await fetch(WA_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${WHATSAPP_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const t = await res.text();
    console.error('WA send error:', t);
  }
}

// ==== COMMANDES ====
async function cmdPing(args){ return '🏓 Pong'; }

async function cmdWeather(args){
  const q = clean(args);
  if (!q) return '🗺️ Utilisation: weather <ville>';
  const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=fr`).then(r=>r.json());
  if (!g.results?.length) return '❌ Ville non trouvée.';
  const { latitude, longitude, name, country, timezone } = g.results[0];
  const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=${encodeURIComponent(timezone)}`).then(r=>r.json());
  const c = w.current || {};
  const icons = { 0:'☀️ Clair',1:'🌤️',2:'⛅',3:'☁️',45:'🌫️',48:'🌫️',51:'🌧️',53:'🌧️',55:'🌧️',61:'🌦️',63:'🌧️',65:'🌧️',71:'🌨️',73:'🌨️',75:'🌨️',80:'🌦️',81:'🌧️',82:'⛈️',95:'⛈️',96:'⛈️',99:'⛈️' };
  const desc = icons[c.weather_code] || 'Météo actuelle';
  return [
    `📍 ${name} (${country})`,
    `🕒 ${c.time || ''} (${timezone})`,
    `🌡️ ${c.temperature_2m}°C (ressenti ${c.apparent_temperature}°C)`,
    `💧 ${c.relative_humidity_2m}%`,
    `💨 ${c.wind_speed_10m} km/h`,
    `📝 ${desc}`
  ].filter(Boolean).join('\n');
}

async function cmdRate(args){
  const parts = clean(args).split(' ').filter(Boolean);
  if (parts.length<2) return '💱 Utilisation: rate <DE> <VERS> (ex: rate EUR XOF)';
  const [from, to] = parts.map(s => s.toUpperCase());
  const data = await fetch(`https://api.exchangerate.host/convert?from=${from}&to=${to}`).then(r=>r.json());
  if (data?.result == null) return '❌ Devises invalides.';
  return `💱 1 ${code(from)} = ${data.result.toFixed(6)} ${code(to)}`;
}

async function cmdTranslate(args){
  const m = clean(args).match(/^(\w{2})(?:-|_|\s)?\s+(.*)$/);
  if (!m) return '🌍 Utilisation: translate <lang> <texte>\nEx: translate en Bonjour';
  const lang = m[1].toLowerCase();
  const q = m[2];
  const data = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${encodeURIComponent('auto|' + lang)}`).then(r=>r.json());
  const out = data?.responseData?.translatedText;
  return out ? `🈯 Traduction (${lang})\n— ${out}` : '❌ Traduction indisponible.';
}

async function cmdWiki(args){
  const q = clean(args);
  if (!q) return '📚 Utilisation: wiki <requête>';
  const data = await fetch(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`).then(r=>r.json());
  if (!data?.extract) return '❌ Rien trouvé sur Wikipédia.';
  const title = data.title;
  const extract = data.extract.length>900 ? data.extract.slice(0,900)+'…' : data.extract;
  const link = data?.content_urls?.desktop?.page || `https://fr.wikipedia.org/wiki/${encodeURIComponent(title)}`;
  return `📚 *${title}*\n${extract}\n\n🔗 ${link}`;
}

async function cmdDefine(args){
  const q = clean(args);
  if (!q) return '📕 Utilisation: define <mot>';
  const tryLang = async (lang) => {
    const u = `https://api.dictionaryapi.dev/api/v2/entries/${lang}/${encodeURIComponent(q)}`;
    const r = await fetch(u);
    if (!r.ok) return null;
    return r.json();
  };
  let data = await tryLang('fr'); if (!data) data = await tryLang('en');
  if (!Array.isArray(data)) return '❌ Définition introuvable.';
  const entry = data[0];
  const defs = entry.meanings?.[0]?.definitions?.slice(0,3).map((d,i)=>`${i+1}. ${d.definition}`).join('\n');
  return defs ? `📕 *${entry.word}*\n${defs}` : '❌ Définition introuvable.';
}

async function cmdShorten(args){
  const u = clean(args);
  if (!u) return '🔗 Utilisation: shorten <url>';
  const shortUrl = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(u)}`).then(r=>r.text());
  return shortUrl.startsWith('http') ? `🔗 ${shortUrl}` : '❌ URL invalide.';
}

async function cmdTime(args){
  const q = clean(args);
  if (!q) return '⏰ Utilisation: time <ville|fuseau>';
  if (q.includes('/')) {
    const data = await fetch(`https://worldtimeapi.org/api/timezone/${encodeURIComponent(q)}`).then(r=>r.json());
    return data?.datetime ? `⏰ ${q}\n${data.datetime}` : '❌ Fuseau invalide.';
  }
  const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=fr`).then(r=>r.json());
  if (!g.results?.length) return '❌ Ville non trouvée.';
  const tz = g.results[0].timezone;
  const t = await fetch(`https://worldtimeapi.org/api/timezone/${encodeURIComponent(tz)}`).then(r=>r.json());
  return t?.datetime ? `⏰ ${g.results[0].name} — ${tz}\n${t.datetime}` : '❌ Heure indisponible.';
}

const COMMANDS = {
  ping: cmdPing,
  weather: cmdWeather,
  rate: cmdRate,
  translate: cmdTranslate,
  wiki: cmdWiki,
  define: cmdDefine,
  shorten: cmdShorten,
  time: cmdTime
};

function parseCommand(text){
  const t = clean(text).replace(/^\//, '');
  const [cmd, ...rest] = t.split(' ');
  return { cmd: cmd?.toLowerCase(), args: rest.join(' ') };
}

// ===== Webhook Verify (GET) =====
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// ===== Webhook Receiver (POST) =====
app.post('/webhook', async (req, res) => {
  try {
    const entry = req.body?.entry?.[0];
    const change = entry?.changes?.[0];
    const msg = change?.value?.messages?.[0];
    const from = msg?.from; // ex: 336...

    if (from && msg?.type === 'text') {
      const text = msg.text.body || '';
      const { cmd, args } = parseCommand(text);

      if (COMMANDS[cmd]) {
        const out = await COMMANDS[cmd](args);
        await sendText(from, out);
      } else {
        await sendText(from,
          '🤖 Commandes:\n' +
          '• weather <ville>\n' +
          '• rate <DE> <VERS>\n' +
          '• translate <lang> <texte>\n' +
          '• wiki <requête>\n' +
          '• define <mot>\n' +
          '• shorten <url>\n' +
          '• time <ville|fuseau>\n' +
          '• ping');
      }
    }
    res.sendStatus(200);
  } catch (e) {
    console.error('Webhook error', e);
    res.sendStatus(200);
  }
});

// Health check
app.get('/', (_req, res) => res.send('WhamiBot OK'));

app.listen(PORT, () => console.log(`✅ WhamiBot en écoute sur :${PORT}`));
