package com.krikbuzz.controller;

import com.krikbuzz.ai.AskTheMatchService;
import com.krikbuzz.dto.AskDtos.AskRequest;
import com.krikbuzz.dto.AskDtos.AskResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}/ask")
public class AskController {

    private final AskTheMatchService askTheMatchService;

    public AskController(AskTheMatchService askTheMatchService) {
        this.askTheMatchService = askTheMatchService;
    }

    @PostMapping
    public AskResponse ask(
            @PathVariable("id") String matchId,
            @Valid @RequestBody AskRequest request) {
        return askTheMatchService.ask(matchId, request.question());
    }
}
