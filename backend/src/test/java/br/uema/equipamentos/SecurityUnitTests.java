package br.uema.equipamentos;

import br.uema.equipamentos.security.AuthenticatedUser;
import br.uema.equipamentos.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class SecurityUnitTests {

    @Test
    void deveGerarEValidarTokenJwt() {
        JwtService jwtService = new JwtService("segredo-teste-uema-2026", 3600000L, new ObjectMapper());
        AuthenticatedUser user = new AuthenticatedUser(3, "Prof. Ana", "ana.ribeiro@uema.br", "PROFESSOR");

        String token = jwtService.generateToken(user);
        assertNotNull(token);

        Optional<Integer> idExtraido = jwtService.validateAndExtractUserId(token);
        assertTrue(idExtraido.isPresent());
        assertEquals(3, idExtraido.get());

        assertTrue(jwtService.validateAndExtractUserId(token + "adulterado").isEmpty());
    }

    @Test
    void deveValidarBcryptPadrao() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        String seedHash = "$2a$10$eJCG0PgGn0a4/CbDDrOidORcoAge355nb/GCyCw2LueYstxMv6Vce";
        assertTrue(encoder.matches("123456", seedHash));
        assertFalse(encoder.matches("senha-errada", seedHash));
    }
}
