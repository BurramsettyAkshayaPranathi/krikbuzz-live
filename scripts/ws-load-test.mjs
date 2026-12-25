/**
 * Standalone 50-client WebSocket load & reconnect replay verifier.
 * Run against any live local or deployed Krikbuzz Live backend:
 *   node scripts/ws-load-test.mjs ws://localhost:8080 demo 50
 */
const WS_BASE = (process.argv[2] || 'ws://localhost:8080').replace(/\/+$/, '');
const MATCH_ID = process.argv[3] || 'demo';
const CLIENT_COUNT = Number(process.argv[4] || 50);
const DURATION_MS = Number(process.argv[5] || 15000);

console.log(`Connecting ${CLIENT_COUNT} simultaneous WebSocket clients to ${WS_BASE}/ws?matchId=${MATCH_ID}&since=0 ...`);

const clients = [];
const seqsByClient = new Map();
const firstSeenBySeq = new Map();
const latenciesMs = [];
let duplicates = 0;
let outOfOrder = 0;
let connected = 0;

await new Promise((resolve) => {
  for (let i = 0; i < CLIENT_COUNT; i++) {
    const id = i;
    const seen = new Set();
    let lastSeq = 0;
    seqsByClient.set(id, []);

    const ws = new WebSocket(`${WS_BASE}/ws?matchId=${MATCH_ID}&since=0`);
    clients.push(ws);

    ws.addEventListener('open', () => {
      connected += 1;
      if (connected === CLIENT_COUNT) resolve();
    });

    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.type !== 'ball') return;
      const now = Date.now();
      const seq = Number(msg.seq);

      if (seen.has(seq)) {
        duplicates += 1;
        return;
      }
      if (seq < lastSeq) {
        outOfOrder += 1;
      }
      seen.add(seq);
      lastSeq = seq;
      seqsByClient.get(id).push(seq);

      if (!msg.replayed) {
        if (!firstSeenBySeq.has(seq)) {
          firstSeenBySeq.set(seq, now);
        } else {
          latenciesMs.push(now - firstSeenBySeq.get(seq));
        }
      }
    });
  }
  setTimeout(resolve, 10000);
});

console.log(`Connected: ${connected}/${CLIENT_COUNT}. Listening for ${DURATION_MS / 1000}s...`);
await new Promise((r) => setTimeout(r, DURATION_MS));

// Verify reconnect replay for client #0
const client0Seqs = seqsByClient.get(0) || [];
const disconnectAt = client0Seqs.length > 2 ? client0Seqs[client0Seqs.length - 2] : 0;
const replayReceived = [];
const wsReplay = new WebSocket(`${WS_BASE}/ws?matchId=${MATCH_ID}&since=${disconnectAt}`);
await new Promise((resolve) => {
  wsReplay.addEventListener('message', (e) => {
    const msg = JSON.parse(String(e.data));
    if (msg.type === 'ball') replayReceived.push(msg.seq);
  });
  setTimeout(() => {
    wsReplay.close();
    resolve();
  }, 4000);
});

for (const ws of clients) ws.close();

const maxLat = latenciesMs.length ? Math.max(...latenciesMs) : 0;
const avgLat = latenciesMs.length ? (latenciesMs.reduce((a, b) => a + b, 0) / latenciesMs.length).toFixed(1) : '0.0';
const maxReceived = Math.max(...Array.from(seqsByClient.values()).map((a) => a.length), 0);
const minReceived = Math.min(...Array.from(seqsByClient.values()).map((a) => a.length), 0);

console.log('\n=== KRIKBUZZ LIVE WS LOAD TEST SUMMARY ===');
console.log(`Clients connected     : ${connected}/${CLIENT_COUNT}`);
console.log(`Balls per client      : min=${minReceived}, max=${maxReceived}`);
console.log(`Fan-out latency (avg) : ${avgLat} ms`);
console.log(`Fan-out latency (max) : ${maxLat} ms (target < 1000 ms)`);
console.log(`Duplicates detected   : ${duplicates}`);
console.log(`Out-of-order frames   : ${outOfOrder}`);
console.log(`Reconnect since=${disconnectAt} -> replayed seqs: [${replayReceived.join(', ')}]`);
