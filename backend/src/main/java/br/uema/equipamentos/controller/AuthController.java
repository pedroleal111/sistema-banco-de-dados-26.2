package br.uema.equipamentos.controller;

import br.uema.equipamentos.exception.BusinessException;
import br.uema.equipamentos.security.AuthenticatedUser;
import br.uema.equipamentos.security.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public record CredenciaisLogin(@NotBlank @Email String email, @NotBlank String senha) {}

    private record RegistroAuth(int id, String nome, String email, String hash, String perfil, boolean ativo) {}

    @GetMapping("/health")
    public Map<String, Object> statusBanco() {
        Integer ok = jdbc.queryForObject("SELECT 1", Integer.class);
        return Map.of("status", "UP", "mysql", ok != null && ok == 1 ? "CONECTADO" : "FALHA");
    }

    @PostMapping("/auth/login")
    public Map<String, Object> autenticar(@Valid @RequestBody CredenciaisLogin body) {
        List<RegistroAuth> lista = jdbc.query(
                "SELECT id_usuario, nome, email, senha_hash, perfil, ativo FROM usuario WHERE email = ?",
                (rs, i) -> new RegistroAuth(
                        rs.getInt("id_usuario"),
                        rs.getString("nome"),
                        rs.getString("email"),
                        rs.getString("senha_hash"),
                        rs.getString("perfil"),
                        rs.getBoolean("ativo")
                ),
                body.email().trim().toLowerCase()
        );

        if (lista.isEmpty()) {
            throw new BusinessException("E-mail ou senha incorretos.", HttpStatus.UNAUTHORIZED);
        }

        RegistroAuth reg = lista.get(0);
        if (!passwordEncoder.matches(body.senha(), reg.hash())) {
            throw new BusinessException("E-mail ou senha incorretos.", HttpStatus.UNAUTHORIZED);
        }

        if (!reg.ativo()) {
            throw new BusinessException("Esta conta está desativada. Procure a administração.", HttpStatus.FORBIDDEN);
        }

        AuthenticatedUser principal = new AuthenticatedUser(reg.id(), reg.nome(), reg.email(), reg.perfil());
        String jwt = jwtService.generateToken(principal);

        return Map.of(
                "token", jwt,
                "expiracaoMs", jwtService.getExpirationMs(),
                "usuario", principal
        );
    }

    @GetMapping("/auth/me")
    public AuthenticatedUser perfilAtual(@AuthenticationPrincipal AuthenticatedUser user) {
        return user;
    }
}
