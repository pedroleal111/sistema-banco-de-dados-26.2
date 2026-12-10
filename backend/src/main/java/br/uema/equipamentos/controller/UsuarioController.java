package br.uema.equipamentos.controller;

import br.uema.equipamentos.exception.BusinessException;
import br.uema.equipamentos.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;

    public UsuarioController(JdbcTemplate jdbc, PasswordEncoder encoder) {
        this.jdbc = jdbc;
        this.encoder = encoder;
    }

    public record UsuarioResumo(int idUsuario, String nome, String email, String perfil, boolean ativo) {}

    public record NovoUsuarioReq(
            @NotBlank String nome,
            @NotBlank @Email String email,
            @NotBlank String senha,
            @NotBlank @Pattern(regexp = "PROFESSOR|RESPONSAVEL_TI|ADMINISTRADOR") String perfil
    ) {}

    public record AtualizarUsuarioReq(
            @NotBlank String nome,
            @NotBlank @Email String email,
            String senha,
            @NotBlank @Pattern(regexp = "PROFESSOR|RESPONSAVEL_TI|ADMINISTRADOR") String perfil,
            boolean ativo
    ) {}

    public record StatusAtivoReq(boolean ativo) {}

    @GetMapping
    public List<UsuarioResumo> listarTodos() {
        return jdbc.query(
                "SELECT id_usuario, nome, email, perfil, ativo FROM usuario ORDER BY nome ASC",
                (rs, i) -> new UsuarioResumo(
                        rs.getInt("id_usuario"),
                        rs.getString("nome"),
                        rs.getString("email"),
                        rs.getString("perfil"),
                        rs.getBoolean("ativo")
                )
        );
    }

    @GetMapping("/professores")
    public List<UsuarioResumo> listarProfessoresAtivos() {
        return jdbc.query(
                "SELECT id_usuario, nome, email, perfil, ativo FROM usuario WHERE ativo = 1 ORDER BY nome ASC",
                (rs, i) -> new UsuarioResumo(
                        rs.getInt("id_usuario"),
                        rs.getString("nome"),
                        rs.getString("email"),
                        rs.getString("perfil"),
                        rs.getBoolean("ativo")
                )
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResumo cadastrar(@Valid @RequestBody NovoUsuarioReq req) {
        String emailNorm = req.email().trim().toLowerCase();
        String hash = encoder.encode(req.senha());
        KeyHolder kh = new GeneratedKeyHolder();

        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO usuario (nome, email, senha_hash, perfil, ativo) VALUES (?, ?, ?, ?, 1)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, req.nome().trim());
            ps.setString(2, emailNorm);
            ps.setString(3, hash);
            ps.setString(4, req.perfil());
            return ps;
        }, kh);

        int id = kh.getKey() != null ? kh.getKey().intValue() : 0;
        return new UsuarioResumo(id, req.nome().trim(), emailNorm, req.perfil(), true);
    }

    @PutMapping("/{id}")
    public UsuarioResumo editar(
            @PathVariable int id,
            @Valid @RequestBody AtualizarUsuarioReq req,
            @AuthenticationPrincipal AuthenticatedUser logado
    ) {
        if (logado.idUsuario() == id && !req.ativo()) {
            throw new BusinessException("Voce nao pode desativar o seu proprio usuario.");
        }
        String emailNorm = req.email().trim().toLowerCase();
        int linhas;
        if (req.senha() != null && !req.senha().isBlank()) {
            linhas = jdbc.update(
                    "UPDATE usuario SET nome = ?, email = ?, senha_hash = ?, perfil = ?, ativo = ? WHERE id_usuario = ?",
                    req.nome().trim(), emailNorm, encoder.encode(req.senha()), req.perfil(), req.ativo() ? 1 : 0, id
            );
        } else {
            linhas = jdbc.update(
                    "UPDATE usuario SET nome = ?, email = ?, perfil = ?, ativo = ? WHERE id_usuario = ?",
                    req.nome().trim(), emailNorm, req.perfil(), req.ativo() ? 1 : 0, id
            );
        }
        if (linhas == 0) {
            throw new BusinessException("Usuario nao encontrado.", HttpStatus.NOT_FOUND);
        }
        return new UsuarioResumo(id, req.nome().trim(), emailNorm, req.perfil(), req.ativo());
    }

    @PatchMapping("/{id}/ativo")
    public Map<String, Object> alterarSituacao(
            @PathVariable int id,
            @RequestBody StatusAtivoReq req,
            @AuthenticationPrincipal AuthenticatedUser logado
    ) {
        if (logado.idUsuario() == id && !req.ativo()) {
            throw new BusinessException("Voce nao pode desativar o seu proprio usuario.");
        }
        int linhas = jdbc.update("UPDATE usuario SET ativo = ? WHERE id_usuario = ?", req.ativo() ? 1 : 0, id);
        if (linhas == 0) {
            throw new BusinessException("Usuario nao encontrado.", HttpStatus.NOT_FOUND);
        }
        return Map.of("idUsuario", id, "ativo", req.ativo());
    }
}
