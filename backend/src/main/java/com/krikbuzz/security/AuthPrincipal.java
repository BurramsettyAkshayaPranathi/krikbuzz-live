package com.krikbuzz.security;

import com.krikbuzz.entity.Role;
import java.util.UUID;

public record AuthPrincipal(
        UUID id,
        String email,
        String name,
        Role role
) {}
