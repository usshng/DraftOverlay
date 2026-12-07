// Cliente WebSocket mínimo para los eventos del cliente de LoL (LCU).
//
// El cliente avisa al instante de cada cambio (picks, skins, baneos...) en vez de
// tener que preguntarle cada X ms. Solo se suscribe y lee: no envía nada más que
// las suscripciones. Va escrito a mano (sin dependencias) para poder aceptar el
// certificado autofirmado del cliente solo en esta conexión a 127.0.0.1.

const tls = require('tls');
const crypto = require('crypto');

function frame(payload, opcode) {
  const data = Buffer.from(payload);
  const len = data.length;
  let head;
  if (len < 126) {
    head = Buffer.alloc(2);
    head[1] = 0x80 | len;
  } else if (len < 65536) {
    head = Buffer.alloc(4);
    head[1] = 0x80 | 126;
    head.writeUInt16BE(len, 2);
  } else {
    head = Buffer.alloc(10);
    head[1] = 0x80 | 127;
    head.writeBigUInt64BE(BigInt(len), 2);
  }
  head[0] = 0x80 | opcode;
  const mask = crypto.randomBytes(4); // los clientes WebSocket deben enmascarar
  for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
  return Buffer.concat([head, mask, data]);
}

// events: nombres WAMP, p. ej. 'OnJsonApiEvent_lol-champ-select_v1_session'.
// onEvent(nombre, { data, eventType, uri }) por cada evento; onClose() al cerrarse.
function connect({ port, token }, events, onEvent, onClose) {
  const auth = Buffer.from('riot:' + token).toString('base64');
  let buf = Buffer.alloc(0), open = false, parts = [], closed = false;

  const sock = tls.connect({
    host: '127.0.0.1', port,
    rejectUnauthorized: false, // certificado autofirmado del cliente; solo localhost
  }, () => {
    sock.write(
      'GET / HTTP/1.1\r\n' +
      `Host: 127.0.0.1:${port}\r\n` +
      'Upgrade: websocket\r\nConnection: Upgrade\r\n' +
      `Sec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\n` +
      'Sec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: wamp\r\n' +
      `Authorization: Basic ${auth}\r\n\r\n`);
  });
  sock.setNoDelay(true);

  function readFrames() {
    for (;;) {
      if (buf.length < 2) return;
      const fin = buf[0] & 0x80, op = buf[0] & 0x0f, masked = buf[1] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const maskAt = off;
      if (masked) off += 4;
      if (buf.length < off + len) return;
      const payload = Buffer.from(buf.subarray(off, off + len));
      if (masked) for (let i = 0; i < len; i++) payload[i] ^= buf[maskAt + (i & 3)];
      buf = buf.subarray(off + len);

      if (op === 8) { sock.end(); return; }                // cierre
      if (op === 9) { sock.write(frame(payload, 10)); continue; } // ping -> pong
      if (op !== 0 && op !== 1) continue;
      parts.push(payload);
      if (!fin) continue;
      const text = Buffer.concat(parts).toString('utf8');
      parts = [];
      let msg;
      try { msg = JSON.parse(text); } catch { continue; }
      // Evento WAMP: [8, nombre, { data, eventType, uri }]
      if (Array.isArray(msg) && msg[0] === 8 && msg[2]) onEvent(msg[1], msg[2]);
    }
  }

  sock.on('data', chunk => {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
    if (!open) {
      const end = buf.indexOf('\r\n\r\n');
      if (end < 0) return;
      if (!/^HTTP\/1\.1 101/.test(buf.subarray(0, end).toString())) { sock.destroy(); return; }
      open = true;
      buf = buf.subarray(end + 4);
      for (const ev of events) sock.write(frame(JSON.stringify([5, ev]), 1));
    }
    readFrames();
  });
  sock.on('error', () => {});
  sock.on('close', () => { if (!closed) { closed = true; onClose(); } });
  sock.setTimeout(0);

  return {
    get open() { return open && !closed; },
    close() { closed = true; sock.destroy(); },
  };
}

module.exports = { connect };
