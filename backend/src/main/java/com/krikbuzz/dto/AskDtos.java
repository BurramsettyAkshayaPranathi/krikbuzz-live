package com.krikbuzz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class AskDtos {
    private AskDtos() {}

    public record AskRequest(
            @NotBlank(message = "Question cannot be empty")
            @Size(max = 300, message = "Question must be 300 characters or fewer")
            String question
    ) {}

    public record AskResponse(
            String answer,
            boolean grounded,
            boolean refused,
            String source,
            List<String> factsUsed
    ) {}
}
