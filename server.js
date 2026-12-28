const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const rooms = new Map();
app.use(express.static('public'));
app.get('/health', (_req, res) => res.json({ ok: true }));

const code = () => crypto.randomBytes(3).toString('hex').toUpperCase();
const cleanName = s => String(s || '').trim().slice(0, 24);
function publicRoom(r) {
  return { code: r.code, hostId: r.hostId, started: r.started, finished: r.finished,
    current: r.current, question: r.question ? { text: r.question.text, kind: r.question.kind, options: r.question.options, revealed: r.question.revealed, answer: r.question.revealed ? r.question.answer : null } : null,
    players: r.players.map(p => ({ id: p.id, name: p.name, score: p.score, total: p.total, done: p.done })),
    message: r.message || '' };
}
function sendRoom(r) { io.to(r.code).emit('room', publicRoom(r)); }
function sendError(socket, message) { socket.emit('errorMessage', message); }
function nextPlayer(r) {
  for (let k = 1; k <= r.players.length; k++) {
    const i = (r.current + k) % r.players.length;
    if (r.players[i].done < r.players[i].total) { r.current = i; return; }
  }
  r.finished = true;
}

io.on('connection', socket => {
  socket.on('createRoom', ({ name }) => {
    name = cleanName(name); if (!name) return sendError(socket, 'Entre ton nom.');
    let roomCode; do { roomCode = code(); } while (rooms.has(roomCode));
    const r = { code: roomCode, hostId: socket.id, players: [{ id: socket.id, name, score: 0, total: 3, done: 0 }], current: 0, started: false, finished: false, question: null };
    rooms.set(roomCode, r); socket.join(roomCode); socket.data.room = roomCode; sendRoom(r);
  });
  socket.on('joinRoom', ({ code: raw, name }) => {
    const roomCode = String(raw || '').trim().toUpperCase(), r = rooms.get(roomCode); name = cleanName(name);
    if (!r) return sendError(socket, 'Cette salle est introuvable. Vérifie le code.');
    if (r.started) return sendError(socket, 'La partie a déjà commencé.');
    if (!name) return sendError(socket, 'Entre ton nom.');
    if (r.players.some(p => p.name.toLowerCase() === name.toLowerCase())) return sendError(socket, 'Ce nom est déjà utilisé dans cette salle.');
    if (r.players.length >= 12) return sendError(socket, 'La salle est complète (12 joueurs maximum).');
    r.players.push({ id: socket.id, name, score: 0, total: 3, done: 0 }); socket.join(roomCode); socket.data.room = roomCode; sendRoom(r);
  });
  socket.on('setQuestions', ({ count }) => {
    const r = rooms.get(socket.data.room); if (!r || socket.id !== r.hostId || r.started) return;
    const n = Math.max(1, Math.min(30, Number(count) || 1)); r.players.forEach(p => p.total = n); sendRoom(r);
  });
  socket.on('startGame', () => {
    const r = rooms.get(socket.data.room); if (!r || socket.id !== r.hostId || r.started) return;
    if (r.players.length < 2) return sendError(socket, 'Il faut au moins 2 joueurs pour commencer.');
    r.started = true; r.current = 0; sendRoom(r);
  });
  socket.on('askQuestion', ({ text, kind, options, answer }) => {
    const r = rooms.get(socket.data.room); if (!r || !r.started || r.finished || r.question) return;
    const p = r.players[r.current]; if (p.id !== socket.id) return sendError(socket, 'Attends ton tour pour poser une question.');
    text = String(text || '').trim().slice(0, 600); answer = String(answer || '').trim().slice(0, 250);
    options = Array.isArray(options) ? options.map(x => String(x).trim().slice(0, 150)).filter(Boolean).slice(0, 4) : [];
    if (!text || !answer || (kind === 'choice' && options.length < 2)) return sendError(socket, 'Ajoute la question, la bonne réponse et au moins deux choix si nécessaire.');
    r.question = { text, answer, options: kind === 'choice' ? options : [], kind: kind === 'choice' ? 'choice' : 'open', revealed: false }; sendRoom(r);
  });
  socket.on('revealAnswer', () => { const r = rooms.get(socket.data.room); if (!r || !r.question || r.question.revealed) return; r.question.revealed = true; sendRoom(r); });
  socket.on('scoreAnswer', ({ winnerId }) => {
    const r = rooms.get(socket.data.room); if (!r || !r.question || !r.question.revealed) return;
    const asker = r.players[r.current], winner = r.players.find(p => p.id === winnerId);
    if (winner && winner.id !== asker.id) { const pts = r.question.kind === 'choice' ? 1 : 2; winner.score += pts; r.message = `${winner.name} gagne ${pts} point${pts === 1 ? '' : 's'} ! ${asker.name} ne marque pas de point.`; }
    else { asker.score += 2; r.message = `Personne n’a répondu correctement : ${asker.name} gagne 2 points !`; }
    asker.done++; r.question = null; if (r.players.every(p => p.done >= p.total)) r.finished = true; else nextPlayer(r); sendRoom(r);
  });
  socket.on('disconnect', () => {
    const r = rooms.get(socket.data.room); if (!r) return;
    r.players = r.players.filter(p => p.id !== socket.id);
    if (!r.players.length) { rooms.delete(r.code); return; }
    if (r.hostId === socket.id) r.hostId = r.players[0].id;
    if (r.started && r.players[r.current]?.id !== socket.id && r.current >= r.players.length) r.current = 0;
    sendRoom(r);
  });
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Jeu de culture prêt sur le port ${port}`));
