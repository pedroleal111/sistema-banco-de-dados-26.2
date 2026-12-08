package br.uema.equipamentos.controller;

import br.uema.equipamentos.exception.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.web.bind.annotation.*;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CatalogoController {

    private final JdbcTemplate jdbc;

    public CatalogoController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // --- SALAS (RF 03) ---
    public record SalaDto(int idSala, String nome, boolean ativa) {}
    public record SalaForm(@NotBlank String nome, Boolean ativa) {}
    public record AtivaPatch(boolean ativa) {}

    @GetMapping("/salas")
    public List<SalaDto> listarSalas(@RequestParam(defaultValue = "false") boolean somenteAtivas) {
        String sql = somenteAtivas
                ? "SELECT id_sala, nome, ativa FROM sala WHERE ativa = 1 ORDER BY nome ASC"
                : "SELECT id_sala, nome, ativa FROM sala ORDER BY nome ASC";
        return jdbc.query(sql, (rs, i) -> new SalaDto(
                rs.getInt("id_sala"),
                rs.getString("nome"),
                rs.getBoolean("ativa")
        ));
    }

    @PostMapping("/salas")
    @ResponseStatus(HttpStatus.CREATED)
    public SalaDto criarSala(@Valid @RequestBody SalaForm form) {
        boolean st = form.ativa() == null || form.ativa();
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO sala (nome, ativa) VALUES (?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, form.nome().trim());
            ps.setInt(2, st ? 1 : 0);
            return ps;
        }, kh);
        int id = kh.getKey() != null ? kh.getKey().intValue() : 0;
        return new SalaDto(id, form.nome().trim(), st);
    }

    @PutMapping("/salas/{id}")
    public SalaDto atualizarSala(@PathVariable int id, @Valid @RequestBody SalaForm form) {
        boolean st = form.ativa() == null || form.ativa();
        int n = jdbc.update("UPDATE sala SET nome = ?, ativa = ? WHERE id_sala = ?",
                form.nome().trim(), st ? 1 : 0, id);
        if (n == 0) throw new BusinessException("Sala nao encontrada.", HttpStatus.NOT_FOUND);
        return new SalaDto(id, form.nome().trim(), st);
    }

    @PatchMapping("/salas/{id}/ativa")
    public Map<String, Object> alternarSala(@PathVariable int id, @RequestBody AtivaPatch body) {
        int n = jdbc.update("UPDATE sala SET ativa = ? WHERE id_sala = ?", body.ativa() ? 1 : 0, id);
        if (n == 0) throw new BusinessException("Sala nao encontrada.", HttpStatus.NOT_FOUND);
        return Map.of("idSala", id, "ativa", body.ativa());
    }

    // --- DISCIPLINAS (RF 04) ---
    public record DisciplinaDto(int idDisciplina, String nome, String codigo) {}
    public record DisciplinaForm(@NotBlank String nome, @NotBlank String codigo) {}

    @GetMapping("/disciplinas")
    public List<DisciplinaDto> listarDisciplinas() {
        return jdbc.query(
                "SELECT id_disciplina, nome, codigo FROM disciplina ORDER BY codigo ASC",
                (rs, i) -> new DisciplinaDto(
                        rs.getInt("id_disciplina"),
                        rs.getString("nome"),
                        rs.getString("codigo")
                )
        );
    }

    @PostMapping("/disciplinas")
    @ResponseStatus(HttpStatus.CREATED)
    public DisciplinaDto criarDisciplina(@Valid @RequestBody DisciplinaForm form) {
        KeyHolder kh = new GeneratedKeyHolder();
        String cod = form.codigo().trim().toUpperCase();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO disciplina (nome, codigo) VALUES (?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, form.nome().trim());
            ps.setString(2, cod);
            return ps;
        }, kh);
        int id = kh.getKey() != null ? kh.getKey().intValue() : 0;
        return new DisciplinaDto(id, form.nome().trim(), cod);
    }

    @PutMapping("/disciplinas/{id}")
    public DisciplinaDto atualizarDisciplina(@PathVariable int id, @Valid @RequestBody DisciplinaForm form) {
        String cod = form.codigo().trim().toUpperCase();
        int n = jdbc.update("UPDATE disciplina SET nome = ?, codigo = ? WHERE id_disciplina = ?",
                form.nome().trim(), cod, id);
        if (n == 0) throw new BusinessException("Disciplina nao encontrada.", HttpStatus.NOT_FOUND);
        return new DisciplinaDto(id, form.nome().trim(), cod);
    }

    @DeleteMapping("/disciplinas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirDisciplina(@PathVariable int id) {
        int n = jdbc.update("DELETE FROM disciplina WHERE id_disciplina = ?", id);
        if (n == 0) throw new BusinessException("Disciplina nao encontrada.", HttpStatus.NOT_FOUND);
    }

    // --- TIPOS DE EQUIPAMENTO (RF 05) ---
    public record TipoEquipDto(int idTipo, String nome, String descricao, int totalUnidades) {}
    public record TipoEquipForm(@NotBlank String nome, String descricao) {}

    @GetMapping("/tipos-equipamento")
    public List<TipoEquipDto> listarTipos() {
        return jdbc.query("""
                SELECT te.id_tipo, te.nome, te.descricao, COUNT(eq.id_equipamento) AS total_unidades
                  FROM tipo_equipamento te
                  LEFT JOIN equipamento eq ON eq.id_tipo = te.id_tipo
                 GROUP BY te.id_tipo, te.nome, te.descricao
                 ORDER BY te.nome ASC
                """,
                (rs, i) -> new TipoEquipDto(
                        rs.getInt("id_tipo"),
                        rs.getString("nome"),
                        rs.getString("descricao"),
                        rs.getInt("total_unidades")
                )
        );
    }

    @PostMapping("/tipos-equipamento")
    @ResponseStatus(HttpStatus.CREATED)
    public TipoEquipDto criarTipo(@Valid @RequestBody TipoEquipForm form) {
        KeyHolder kh = new GeneratedKeyHolder();
        String desc = form.descricao() == null || form.descricao().isBlank() ? null : form.descricao().trim();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO tipo_equipamento (nome, descricao) VALUES (?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, form.nome().trim());
            ps.setString(2, desc);
            return ps;
        }, kh);
        int id = kh.getKey() != null ? kh.getKey().intValue() : 0;
        return new TipoEquipDto(id, form.nome().trim(), desc, 0);
    }

    @PutMapping("/tipos-equipamento/{id}")
    public TipoEquipDto atualizarTipo(@PathVariable int id, @Valid @RequestBody TipoEquipForm form) {
        String desc = form.descricao() == null || form.descricao().isBlank() ? null : form.descricao().trim();
        int n = jdbc.update("UPDATE tipo_equipamento SET nome = ?, descricao = ? WHERE id_tipo = ?",
                form.nome().trim(), desc, id);
        if (n == 0) throw new BusinessException("Tipo de equipamento nao encontrado.", HttpStatus.NOT_FOUND);
        Integer qtd = jdbc.queryForObject("SELECT COUNT(*) FROM equipamento WHERE id_tipo = ?", Integer.class, id);
        return new TipoEquipDto(id, form.nome().trim(), desc, qtd != null ? qtd : 0);
    }

    @DeleteMapping("/tipos-equipamento/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerTipo(@PathVariable int id) {
        Integer qtd = jdbc.queryForObject("SELECT COUNT(*) FROM equipamento WHERE id_tipo = ?", Integer.class, id);
        if (qtd != null && qtd > 0) {
            throw new BusinessException("RF05: Tipo com equipamentos cadastrados nao pode ser removido.", HttpStatus.CONFLICT);
        }
        int n = jdbc.update("DELETE FROM tipo_equipamento WHERE id_tipo = ?", id);
        if (n == 0) throw new BusinessException("Tipo de equipamento nao encontrado.", HttpStatus.NOT_FOUND);
    }

    // --- EQUIPAMENTOS / UNIDADES FISICAS (RF 06, RF 07) ---
    public record EquipamentoDto(
            int idEquipamento,
            int idTipo,
            String tipoNome,
            String identificacao,
            String status,
            boolean possuiHistoricoEmprestimo
    ) {}

    public record EquipamentoForm(
            @NotNull Integer idTipo,
            @NotBlank String identificacao,
            @Pattern(regexp = "DISPONIVEL|MANUTENCAO|INATIVO") String status
    ) {}

    @GetMapping("/equipamentos")
    public List<EquipamentoDto> listarEquipamentos() {
        return jdbc.query("""
                SELECT eq.id_equipamento,
                       eq.id_tipo,
                       te.nome AS tipo_nome,
                       eq.identificacao,
                       eq.status,
                       EXISTS(SELECT 1 FROM emprestimo emp WHERE emp.id_equipamento = eq.id_equipamento) AS ja_emprestado
                  FROM equipamento eq
                  INNER JOIN tipo_equipamento te ON te.id_tipo = eq.id_tipo
                 ORDER BY te.nome ASC, eq.identificacao ASC
                """,
                (rs, i) -> new EquipamentoDto(
                        rs.getInt("id_equipamento"),
                        rs.getInt("id_tipo"),
                        rs.getString("tipo_nome"),
                        rs.getString("identificacao"),
                        rs.getString("status"),
                        rs.getBoolean("ja_emprestado")
                )
        );
    }

    @PostMapping("/equipamentos")
    @ResponseStatus(HttpStatus.CREATED)
    public EquipamentoDto criarEquipamento(@Valid @RequestBody EquipamentoForm form) {
        String st = form.status() == null ? "DISPONIVEL" : form.status();
        String ident = form.identificacao().trim().toUpperCase();
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO equipamento (id_tipo, identificacao, status) VALUES (?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setInt(1, form.idTipo());
            ps.setString(2, ident);
            ps.setString(3, st);
            return ps;
        }, kh);
        int id = kh.getKey() != null ? kh.getKey().intValue() : 0;
        String tipoNome = jdbc.queryForObject(
                "SELECT nome FROM tipo_equipamento WHERE id_tipo = ?",
                String.class,
                form.idTipo()
        );
        return new EquipamentoDto(id, form.idTipo(), tipoNome, ident, st, false);
    }

    @PutMapping("/equipamentos/{id}")
    public EquipamentoDto editarEquipamento(@PathVariable int id, @Valid @RequestBody EquipamentoForm form) {
        String ident = form.identificacao().trim().toUpperCase();
        int n;
        if (form.status() != null) {
            n = jdbc.update(
                    "UPDATE equipamento SET id_tipo = ?, identificacao = ?, status = ? WHERE id_equipamento = ?",
                    form.idTipo(), ident, form.status(), id
            );
        } else {
            n = jdbc.update(
                    "UPDATE equipamento SET id_tipo = ?, identificacao = ? WHERE id_equipamento = ?",
                    form.idTipo(), ident, id
            );
        }
        if (n == 0) throw new BusinessException("Equipamento nao encontrado.", HttpStatus.NOT_FOUND);
        return jdbc.queryForObject("""
                SELECT eq.id_equipamento,
                       eq.id_tipo,
                       te.nome AS tipo_nome,
                       eq.identificacao,
                       eq.status,
                       EXISTS(SELECT 1 FROM emprestimo emp WHERE emp.id_equipamento = eq.id_equipamento) AS ja_emprestado
                  FROM equipamento eq
                  INNER JOIN tipo_equipamento te ON te.id_tipo = eq.id_tipo
                 WHERE eq.id_equipamento = ?
                """,
                (rs, i) -> new EquipamentoDto(
                        rs.getInt("id_equipamento"),
                        rs.getInt("id_tipo"),
                        rs.getString("tipo_nome"),
                        rs.getString("identificacao"),
                        rs.getString("status"),
                        rs.getBoolean("ja_emprestado")
                ),
                id
        );
    }

    @DeleteMapping("/equipamentos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerEquipamento(@PathVariable int id) {
        // Trigger trg_equipamento_before_delete e FK ON DELETE RESTRICT aplicam RF 06
        int n = jdbc.update("DELETE FROM equipamento WHERE id_equipamento = ?", id);
        if (n == 0) throw new BusinessException("Equipamento nao encontrado.", HttpStatus.NOT_FOUND);
    }
}
