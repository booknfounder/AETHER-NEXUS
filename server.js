const path = require('path'), http = require('http');
const express = require('express'), { Server } = require('socket.io');
const app = express();
app.get('/', (q, r) => r.sendFile(path.join(__dirname, 'index.html')));
app.get('/game.js', (q, r) => r.sendFile(path.join(__dirname, 'game.js')));
const srv = http.createServer(app), io = new Server(srv);
const rooms = {}; // CODE -> [{id, ch}]
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { let c; do c = Array.from({ length: 4 }, () => L[Math.random() * L.length | 0]).join(''); while (rooms[c]); return c; };

io.on('connection', s => {
  function leave() {
    if (!s.room) return;
    s.to(s.room).emit('left');
    delete rooms[s.room];
    s.leave(s.room); s.room = null;
  }
  s.on('create', (ch, cb) => {
    leave();
    const c = newCode(); rooms[c] = [{ id: s.id, ch }];
    s.join(c); s.room = c; cb(c);
  });
  s.on('join', (c, ch, cb) => {
    leave();
    c = String(c).toUpperCase();
    const r = rooms[c];
    if (!r) return cb({ err: 'Room not found' });
    if (r.length !== 1) return cb({ err: 'Room is full' });
    r.push({ id: s.id, ch }); s.join(c); s.room = c; cb({});
    io.to(r[0].id).emit('start', { slot: 0, opp: ch });
    io.to(r[1].id).emit('start', { slot: 1, opp: r[0].ch });
  });
  s.on('m', d => { if (s.room) s.to(s.room).emit('m', d); }); // relay game messages
  s.on('leave', leave);
  s.on('disconnect', leave);
});

const PORT = process.env.PORT || 3000;
srv.listen(PORT, () => console.log(`Aether Nexus running: http://localhost:${PORT}`));
