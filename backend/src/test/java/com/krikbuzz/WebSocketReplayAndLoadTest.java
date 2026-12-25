package com.krikbuzz;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.simulator.CricketSimulatorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Real end-to-end WebSocket verification:
 *  - 50 simultaneous clients receiving live broadcasts within < 1 second
 *  - Zero missing messages, zero duplicates, strict ascending sequence order
 *  - Disconnect + reconnect replay (?matchId=demo&since=<lastSeq>) recovers every missed ball
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class WebSocketReplayAndLoadTest {

    @LocalServerPort private int port;
    @Autowired private CricketSimulatorService simulatorService;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void fiftySimultaneousClientsAndReconnectReplay() throws Exception {
        simulatorService.resetMatch("demo", 1);
        HttpClient client = HttpClient.newHttpClient();
        String wsUrl = "ws://localhost:" + port + "/ws?matchId=demo&since=0";

        int clientCount = 50;
        List<WebSocket> sockets = new ArrayList<>(clientCount);
        List<CopyOnWriteArrayList<Integer>> receivedSeqs = new ArrayList<>(clientCount);
        List<CopyOnWriteArrayList<Long>> latenciesMs = new ArrayList<>(clientCount);
        CountDownLatch allReceivedFirstWave = new CountDownLatch(clientCount * 3);

        for (int i = 0; i < clientCount; i++) {
            final int idx = i;
            CopyOnWriteArrayList<Integer> seqList = new CopyOnWriteArrayList<>();
            CopyOnWriteArrayList<Long> latList = new CopyOnWriteArrayList<>();
            receivedSeqs.add(seqList);
            latenciesMs.add(latList);

            ConcurrentHashMap<Integer, Long> sentTimes = new ConcurrentHashMap<>();
            // Connect client
            WebSocket ws = client.newWebSocketBuilder()
                    .buildAsync(URI.create(wsUrl), new WebSocket.Listener() {
                        @Override
                        public CompletionStage<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
                            try {
                                JsonNode node = objectMapper.readTree(data.toString());
                                if ("ball".equals(node.path("type").asText())) {
                                    int seq = node.path("seq").asInt();
                                    seqList.add(seq);
                                    latList.add(System.currentTimeMillis());
                                    if (seq <= 3) allReceivedFirstWave.countDown();
                                }
                            } catch (Exception ignored) {}
                            webSocket.request(1);
                            return null;
                        }
                    }).get(10, TimeUnit.SECONDS);
            ws.request(100);
            sockets.add(ws);
        }

        // Send 3 live balls and measure fan-out latency across all 50 clients
        long[] emitTimes = new long[4];
        for (int seq = 1; seq <= 3; seq++) {
            emitTimes[seq] = System.currentTimeMillis();
            simulatorService.deliverNextBall("demo", null);
            Thread.sleep(60);
        }

        assertTrue(allReceivedFirstWave.await(5, TimeUnit.SECONDS),
                "All 50 clients must receive all 3 balls within 5s");

        long maxLatencyMs = 0;
        for (int i = 0; i < clientCount; i++) {
            List<Integer> seqs = receivedSeqs.get(i);
            assertEquals(List.of(1, 2, 3), seqs, "Client " + i + " must receive exact [1,2,3] with no duplicates");
            long lastBallDelay = latenciesMs.get(i).get(2) - emitTimes[3];
            maxLatencyMs = Math.max(maxLatencyMs, lastBallDelay);
        }
        assertTrue(maxLatencyMs < 1000, "Max 50-client delivery latency must be < 1000ms (was " + maxLatencyMs + "ms)");

        // Disconnect client #0 at seq=3
        sockets.get(0).sendClose(WebSocket.NORMAL_CLOSURE, "simulate disconnect").get(5, TimeUnit.SECONDS);

        // Generate 4 missed balls (seq 4, 5, 6, 7) while client #0 is offline
        for (int k = 0; k < 4; k++) {
            simulatorService.deliverNextBall("demo", null);
        }

        // Reconnect client #0 with since=3 and verify replay [4,5,6,7] + live ball [8] without duplicates
        CopyOnWriteArrayList<Integer> reconnectedSeqs = new CopyOnWriteArrayList<>();
        CountDownLatch replayed = new CountDownLatch(4);
        CountDownLatch gotLive = new CountDownLatch(1);
        WebSocket reconnected = client.newWebSocketBuilder()
                .buildAsync(URI.create("ws://localhost:" + port + "/ws?matchId=demo&since=3"), new WebSocket.Listener() {
                    @Override
                    public CompletionStage<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
                        try {
                            JsonNode node = objectMapper.readTree(data.toString());
                            if ("ball".equals(node.path("type").asText())) {
                                int seq = node.path("seq").asInt();
                                reconnectedSeqs.add(seq);
                                if (seq >= 4 && seq <= 7) replayed.countDown();
                                if (seq == 8) gotLive.countDown();
                            }
                        } catch (Exception ignored) {}
                        webSocket.request(1);
                        return null;
                    }
                }).get(10, TimeUnit.SECONDS);
        reconnected.request(50);

        assertTrue(replayed.await(5, TimeUnit.SECONDS), "Reconnected client must receive missed balls 4..7");
        simulatorService.deliverNextBall("demo", null); // seq 8
        assertTrue(gotLive.await(5, TimeUnit.SECONDS), "Reconnected client must continue receiving live ball 8");
        assertEquals(List.of(4, 5, 6, 7, 8), reconnectedSeqs, "Replayed + live sequence must be strictly ascending with zero duplicates");

        // Cleanup
        reconnected.sendClose(WebSocket.NORMAL_CLOSURE, "done");
        for (int i = 1; i < clientCount; i++) {
            sockets.get(i).sendClose(WebSocket.NORMAL_CLOSURE, "done");
        }
    }
}
