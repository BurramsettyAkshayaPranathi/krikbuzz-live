package com.krikbuzz.service;

import com.krikbuzz.config.AppProperties;
import com.krikbuzz.entity.Role;
import com.krikbuzz.entity.User;
import com.krikbuzz.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

/**
 * Seeds an ADMIN account from environment variables if it doesn't already exist.
 */
@Component
@Order(1)
public class AdminSeedService implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminSeedService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    public AdminSeedService(UserRepository userRepository, PasswordEncoder passwordEncoder, AppProperties properties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = properties.admin().email();
        String password = properties.admin().password();
        String name = properties.admin().name();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return;
        }
        String normalized = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalized)) {
            return;
        }
        User admin = new User(
                UUID.randomUUID(),
                normalized,
                passwordEncoder.encode(password),
                (name == null || name.isBlank()) ? "Krikbuzz Admin" : name.trim(),
                Role.ADMIN,
                Instant.now()
        );
        userRepository.save(admin);
        log.info("Seeded bootstrap ADMIN account: {}", normalized);
    }
}
