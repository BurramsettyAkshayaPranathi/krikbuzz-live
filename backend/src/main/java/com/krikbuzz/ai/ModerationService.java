package com.krikbuzz.ai;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Dual-layer fan chat moderation:
 *  1) Fast deterministic safety net for clear slurs, threats, profanity, spam.
 *  2) Gemini AI contextual moderation when GEMINI_API_KEY is configured.
 * Fails safely if Gemini is unavailable (deterministic layer always runs).
 */
@Service
public class ModerationService {

    public record ModerationResult(boolean allowed, String reason, String source) {}

    private static final String SYSTEM_PROMPT = """
            You are a strict live-sports chat moderator.
            Classify the user's cricket chat message as ALLOW or BLOCK.
            BLOCK if it contains: profanity, insults, harassment, hate speech, slurs, threats, violence, sexual content, self-harm, scams, or doxxing.
            ALLOW normal cricket banter, cheering, criticism of shots/tactics, or match reactions.
            Respond strictly in ONE line using this exact format:
            ALLOW
            or
            BLOCK: <short neutral reason under 10 words>
            """;

    private static final List<Pattern> BLOCK_PATTERNS = List.of(
            Pattern.compile("\\b(fuck|fucking|fucker|shit|bitch|asshole|bastard|dickhead|motherfucker|cunt|whore|slut)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(kill\\s+yourself|kys|i\\s+will\\s+kill|die\\s+idiot|go\\s+die|murder\\s+you)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(nigger|faggot|retard|spastic|chutiya|madarchod|behenchod|bhosdike|mc|bc|gandu|harami)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("\\b(idiot|moron|stupid\\s+fan|loser\\s+dog|trash\\s+human|you\\s+suck\\s+die)\\b", Pattern.CASE_INSENSITIVE),
            Pattern.compile("(https?://\\S+\\.(xyz|ru|click|bit\\.ly)|free\\s+crypto|telegram\\s+@)", Pattern.CASE_INSENSITIVE)
    );

    private final GeminiClient geminiClient;

    public ModerationService(GeminiClient geminiClient) {
        this.geminiClient = geminiClient;
    }

    public ModerationResult moderate(String text) {
        if (text == null || text.isBlank()) {
            return new ModerationResult(false, "Message cannot be empty", "RULE");
        }

        // Layer 1: deterministic fast blocklist (always active, zero latency, safe fallback)
        String normalized = text.toLowerCase(Locale.ROOT)
                .replace('@', 'a')
                .replace('0', 'o')
                .replace('1', 'i')
                .replace('$', 's');

        for (Pattern p : BLOCK_PATTERNS) {
            if (p.matcher(text).find() || p.matcher(normalized).find()) {
                return new ModerationResult(false, "Abusive or prohibited language detected", "RULE");
            }
        }

        // Layer 2: Gemini semantic moderation when configured
        if (geminiClient.isConfigured()) {
            Optional<String> reply = geminiClient.generate(SYSTEM_PROMPT, "Message: " + text, 0.0, 32);
            if (reply.isPresent()) {
                String out = reply.get().trim();
                if (out.toUpperCase(Locale.ROOT).startsWith("BLOCK")) {
                    String reason = out.contains(":")
                            ? out.substring(out.indexOf(':') + 1).trim()
                            : "Violates community guidelines";
                    return new ModerationResult(false, reason.isEmpty() ? "Violates community guidelines" : reason, "GEMINI");
                }
                if (out.toUpperCase(Locale.ROOT).startsWith("ALLOW")) {
                    return new ModerationResult(true, "Approved", "GEMINI");
                }
            }
        }

        // Safe pass when clean against rule layer and Gemini unavailable/unconfigured
        return new ModerationResult(true, "Approved", "RULE_FALLBACK");
    }
}
