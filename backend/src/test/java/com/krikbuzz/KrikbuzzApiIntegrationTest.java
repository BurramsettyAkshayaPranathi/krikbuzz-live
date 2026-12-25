package com.krikbuzz;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.service.CricketScoringEngine.DeliveryOutcome;
import com.krikbuzz.service.CricketScoringEngine.ExtraType;
import com.krikbuzz.simulator.CricketSimulatorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class KrikbuzzApiIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private CricketSimulatorService simulatorService;

    @Test
    void healthEndpointReturnsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void fullContractFlow_auth_roles_balls_predictions_chat_ask() throws Exception {
        simulatorService.resetMatch("demo", 1);

        // 1. Signup FAN
        MvcResult signupRes = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"fan1@test.com","password":"password123","name":"Fan One"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("FAN"))
                .andReturn();
        String fanToken = objectMapper.readTree(signupRes.getResponse().getContentAsString()).get("token").asText();

        // 2. Login FAN
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"fan1@test.com","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        // 3. Invalid login rejected
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"fan1@test.com","password":"wrongpassword"}
                                """))
                .andExpect(status().isUnauthorized());

        // 4. Admin-only simulate endpoint rejects unauthenticated (401) and FAN (403)
        mockMvc.perform(post("/api/matches/demo/simulate"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + fanToken))
                .andExpect(status().isForbidden());

        // 5. Login as seeded ADMIN -> simulate works (200)
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@krikbuzz.live","password":"AdminTestPassword!1"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        // 6. Place prediction for Over 1 BEFORE Over 1 starts
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"innings":1,"over":1,"bucket":"6-10"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bucket").value("6-10"));

        // Duplicate prediction rejected with 409
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"innings":1,"over":1,"bucket":"0-5"}
                                """))
                .andExpect(status().isConflict());

        // 7. Bowl exact over (1 wide + 6 legal balls totaling 8 runs -> bucket "6-10" = exact 10 pts!)
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.WIDE, 0, 1, false, null)); // 1 run, 0 legal
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.NONE, 4, 0, false, null)); // 5 runs, 1 legal
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.NONE, 1, 0, false, null)); // 6 runs, 2 legal
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.NONE, 0, 0, false, null)); // 6 runs, 3 legal
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.NONE, 2, 0, false, null)); // 8 runs, 4 legal
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.NONE, 0, 0, false, null)); // 8 runs, 5 legal
        simulatorService.deliverNextBall("demo", new DeliveryOutcome(ExtraType.NONE, 0, 0, false, null)); // 8 runs, 6 legal (over complete!)

        // Prediction for over 1 must now be locked (409)
        mockMvc.perform(post("/api/matches/demo/predictions")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"innings":1,"over":1,"bucket":"6-10"}
                                """))
                .andExpect(status().isConflict());

        // Verify /balls?since=3 returns balls 4,5,6,7 strictly ascending and over 1 = "1.0"
        MvcResult ballsRes = mockMvc.perform(get("/api/matches/demo/balls?since=3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balls", hasSize(4)))
                .andExpect(jsonPath("$.balls[0].seq").value(4))
                .andExpect(jsonPath("$.balls[3].seq").value(7))
                .andExpect(jsonPath("$.balls[3].oversDisplay").value("1.0"))
                .andExpect(jsonPath("$.balls[3].scoreRuns").value(8))
                .andReturn();
        assertNotNull(ballsRes);

        // Verify leaderboard awarded 10 points to Fan One
        mockMvc.perform(get("/api/matches/demo/leaderboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.leaderboard[0].name").value("Fan One"))
                .andExpect(jsonPath("$.leaderboard[0].totalPoints").value(10));

        // 8. Admin simulate endpoint succeeds
        mockMvc.perform(post("/api/matches/demo/simulate")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ball.seq").value(8));

        // 9. Chat moderation blocks abusive message with HTTP 422
        mockMvc.perform(post("/api/matches/demo/chat")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"you are a fucking idiot"}
                                """))
                .andExpect(status().isUnprocessableEntity());

        // Clean chat message succeeds
        mockMvc.perform(post("/api/matches/demo/chat")
                        .header("Authorization", "Bearer " + fanToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"text":"What a cracking shot!"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.text").value("What a cracking shot!"));

        // 10. Ask the Match grounded answer & out-of-scope refusal
        MvcResult askScore = mockMvc.perform(post("/api/matches/demo/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"question":"Who is the top scorer?"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grounded").value(true))
                .andExpect(jsonPath("$.refused").value(false))
                .andReturn();
        JsonNode scoreNode = objectMapper.readTree(askScore.getResponse().getContentAsString());
        assertTrue(scoreNode.get("answer").asText().contains("Rohit Sharma")
                || scoreNode.get("answer").asText().contains("Shubman Gill"));

        mockMvc.perform(post("/api/matches/demo/ask")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"question":"What is the weather forecast tomorrow?"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refused").value(true));
    }
}
