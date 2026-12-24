/*
 * server.js
 * ---------
 * 1. Serves the game files.
 * 2. Runs the "play together" rooms on the same address, at /ws:
 *      - one player HOSTS a room (room name + password),
 *      - one player JOINS it with the same room name + password,
 *      - after that the server just passes messages between the two.
 *    Rooms live in memory only and vanish when the host leaves. No accounts.
 */
const express = require('express');
const http = require('http');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use('/js', express.static(path.join(__dirname, 'js')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/index.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Small page for checking that a tablet's browser can do everything multiplayer needs.
app.get(['/nettest', '/nettest.html'], (req, res) => {
  res.sendFile(path.join(__dirname, 'nettest.html'));
});

app.get('/favicon.svg', (req, res) => {
  res.sendFile(path.join(__dirname, 'favicon.svg'));
});

app.get('/favicon-32.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'favicon-32.png'));
});

app.get('/favicon.ico', (req, res) => {
  res.type('image/png').sendFile(path.join(__dirname, 'favicon-32.png'));
});

app.get('/apple-touch-icon.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'apple-touch-icon.png'));
});

app.use((req, res) => {
  res.status(404).send('Not found');
});

const server = http.createServer(app);

// ------------------------------------------------------------------
// Play-together rooms
// ------------------------------------------------------------------
const MAX_ROOMS = 50;
const MAX_MESSAGE_BYTES = 512 * 1024;      // one game picture is a few KB; this is generous
const MAX_QUEUED_BYTES = 1024 * 1024;      // if a player's connection is this far behind, skip pictures
const MAX_BAD_TRIES = 8;                   // wrong passwords allowed per address per minute
const HEARTBEAT_MS = 20000;

const rooms = new Map();                   // room key -> { key, salt, hash, host, guest }
const badTries = new Map();                // address -> { count, resetAt }

const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: MAX_MESSAGE_BYTES,
  perMessageDeflate: false                 // pictures are already compressed
});

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 32);
}

function passwordMatches(room, password) {
  const tried = hashPassword(password, room.salt);
  return tried.length === room.hash.length && crypto.timingSafeEqual(tried, room.hash);
}

function tooManyBadTries(address) {
  const entry = badTries.get(address);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) { badTries.delete(address); return false; }
  return entry.count >= MAX_BAD_TRIES;
}

function noteBadTry(address) {
  const now = Date.now();
  let entry = badTries.get(address);
  if (!entry || now > entry.resetAt) entry = { count: 0, resetAt: now + 60000 };
  entry.count += 1;
  badTries.set(address, entry);
}

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function otherPlayer(ws) {
  const room = ws.room;
  if (!room) return null;
  return ws.role === 'host' ? room.guest : room.host;
}

// Take a player out of their room and tell the other one.
function leaveRoom(ws) {
  const room = ws.room;
  if (!room) return;
  ws.room = null;
  if (ws.role === 'host' && room.host === ws) {
    rooms.delete(room.key);
    if (room.guest) {
      room.guest.room = null;
      send(room.guest, { t: 'host-left' });
    }
  } else if (ws.role === 'guest' && room.guest === ws) {
    room.guest = null;
    send(room.host, { t: 'peer-leave' });
  }
  ws.role = null;
}

function handleHost(ws, msg) {
  const name = cleanText(msg.name, 12) || 'PLAYER 1';
  const roomName = cleanText(msg.room, 16);
  const password = cleanText(msg.pass, 24);
  if (!roomName || !password) return send(ws, { t: 'err', code: 'missing' });
  const key = roomName.toLowerCase();

  leaveRoom(ws);
  const existing = rooms.get(key);
  if (existing) {
    // Same room + same password = the host coming back after a dropped connection.
    if (tooManyBadTries(ws.address)) return send(ws, { t: 'err', code: 'slow' });
    if (!passwordMatches(existing, password)) {
      noteBadTry(ws.address);
      return send(ws, { t: 'err', code: 'taken' });
    }
    const oldHost = existing.host;
    existing.host = ws;
    ws.room = existing; ws.role = 'host'; ws.playerName = name;
    if (oldHost && oldHost !== ws) { oldHost.room = null; oldHost.role = null; oldHost.terminate(); }
    send(ws, { t: 'ok', role: 'host', room: roomName, peer: existing.guest ? existing.guest.playerName : null });
    if (existing.guest) send(existing.guest, { t: 'host-back', name });
    return;
  }
  if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'err', code: 'full' });

  const salt = crypto.randomBytes(16);
  const room = { key, salt, hash: hashPassword(password, salt), host: ws, guest: null };
  rooms.set(key, room);
  ws.room = room; ws.role = 'host'; ws.playerName = name;
  send(ws, { t: 'ok', role: 'host', room: roomName, peer: null });
}

function handleJoin(ws, msg) {
  const name = cleanText(msg.name, 12) || 'PLAYER 2';
  const roomName = cleanText(msg.room, 16);
  const password = cleanText(msg.pass, 24);
  if (!roomName || !password) return send(ws, { t: 'err', code: 'missing' });
  if (tooManyBadTries(ws.address)) return send(ws, { t: 'err', code: 'slow' });

  leaveRoom(ws);
  const room = rooms.get(roomName.toLowerCase());
  if (!room) return send(ws, { t: 'err', code: 'noroom' });
  if (!passwordMatches(room, password)) {
    noteBadTry(ws.address);
    return send(ws, { t: 'err', code: 'badpass' });
  }
  // Someone already in the second seat (usually the same tablet reconnecting): the newcomer takes it.
  const oldGuest = room.guest;
  room.guest = ws;
  ws.room = room; ws.role = 'guest'; ws.playerName = name;
  if (oldGuest && oldGuest !== ws) { oldGuest.room = null; oldGuest.role = null; oldGuest.terminate(); }
  send(ws, { t: 'ok', role: 'guest', room: roomName, peer: room.host ? room.host.playerName : null });
  send(room.host, { t: 'peer-join', name });
}

wss.on('connection', (ws, req) => {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  ws.address = forwarded || req.socket.remoteAddress || 'unknown';
  ws.alive = true;
  ws.room = null;
  ws.role = null;
  ws.playerName = '';

  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => { /* the close handler tidies up */ });
  ws.on('close', () => leaveRoom(ws));

  ws.on('message', (data, isBinary) => {
    // Pictures: host -> guest only. Skipped if the guest's connection is falling behind.
    if (isBinary) {
      if (ws.role !== 'host') return;
      const guest = ws.room && ws.room.guest;
      if (guest && guest.readyState === 1 && guest.bufferedAmount < MAX_QUEUED_BYTES) {
        guest.send(data, { binary: true });
      }
      return;
    }

    const text = data.toString();
    let msg = null;
    try { msg = JSON.parse(text); } catch (e) { return; }
    if (!msg || typeof msg.t !== 'string') return;

    switch (msg.t) {
      case 'host': return handleHost(ws, msg);
      case 'join': return handleJoin(ws, msg);
      case 'leave': return leaveRoom(ws);
      case 'sping': return send(ws, { t: 'spong', id: msg.id });
      // Names the server itself uses: never pass these through from a player.
      case 'ok': case 'err': case 'peer-join': case 'peer-leave': case 'host-left': case 'host-back': case 'spong':
        return;
      default: {
        const other = otherPlayer(ws);
        if (other && other.readyState === 1) other.send(text);
      }
    }
  });
});

// Drop connections that have silently died (tablet went to sleep, wifi dropped...).
const heartbeat = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.alive) return ws.terminate();
    ws.alive = false;
    try { ws.ping(); } catch (e) { /* closing */ }
  });
}, HEARTBEAT_MS);
wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, HOST, () => {
  console.log(`Soin & Moin Adventures running at http://localhost:${PORT}`);
  // Handy when playing over home wifi: the address to type on the tablets.
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach((name) => {
    (nets[name] || []).forEach((net) => {
      if (net.family === 'IPv4' && !net.internal) console.log(`  on your wifi: http://${net.address}:${PORT}`);
    });
  });
});
