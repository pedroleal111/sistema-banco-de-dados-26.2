package br.uema.equipamentos.controller;

import br.uema.equipamentos.exception.BusinessException;
import br.uema.equipamentos.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.CallableStatementCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.sql.Date;
import java.sql.Time;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/emprestimos")
public class EmprestimoController {

    private final JdbcTemplate jdbc;

    public EmprestimoController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record SolicitarEmprestimoReq(
            Integer idProfessor,
            @NotNull Integer idTipo,
            @NotNull Integer idDisciplina,
            @NotNull Integer idSala,
            @NotNull LocalDate dataEmprestimo,
            @NotNull LocalTime horaSaida,
            @NotNull LocalTime devolucaoPrevista
    ) {}

    public record ConfirmarRetiradaReq(boolean confirmarResponsabilidade) {}

    @GetMapping
    public List<Map<String, Object>> listar(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user.isProfessor()) {
            return jdbc.query(
                    "SELECT * FROM vw_detalhes_emprestimos WHERE id_professor = ? ORDER BY id_emprestimo DESC",
                    (rs, i) -> mapearEmprestimo(rs),
                    user.idUsuario()
            );
        }
        return jdbc.query(
                "SELECT * FROM vw_detalhes_emprestimos ORDER BY id_emprestimo DESC",
                (rs, i) -> mapearEmprestimo(rs)
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> registrarEtapa1(
            @Valid @RequestBody SolicitarEmprestimoReq req,
            @AuthenticationPrincipal AuthenticatedUser operador
    ) {
        int idProf = operador.isProfessor()
                ? operador.idUsuario()
                : (req.idProfessor() != null ? req.idProfessor() : operador.idUsuario());

        Integer novoId = jdbc.execute(
                "{CALL sp_registrar_emprestimo(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}",
                (CallableStatementCallback<Integer>) cs -> {
                    cs.setInt(1, idProf);
                    cs.setInt(2, req.idTipo());
                    cs.setInt(3, req.idDisciplina());
                    cs.setInt(4, req.idSala());
                    cs.setDate(5, Date.valueOf(req.dataEmprestimo()));
                    cs.setTime(6, Time.valueOf(req.horaSaida()));
                    cs.setTime(7, Time.valueOf(req.devolucaoPrevista()));
                    cs.setInt(8, operador.idUsuario());
                    cs.registerOutParameter(9, Types.INTEGER);
                    cs.registerOutParameter(10, Types.INTEGER);
                    cs.execute();
                    return cs.getInt(9);
                }
        );

        return buscarPorId(novoId);
    }

    @PostMapping("/{id}/retirada")
    public Map<String, Object> confirmarRetiradaEtapa2(
            @PathVariable int id,
            @RequestBody ConfirmarRetiradaReq req,
            @AuthenticationPrincipal AuthenticatedUser operador
    ) {
        validarPermissaoEmprestimo(id, operador);
        jdbc.execute(
                "{CALL sp_confirmar_retirada(?, ?, ?)}",
                (CallableStatementCallback<Void>) cs -> {
                    cs.setInt(1, id);
                    cs.setInt(2, req.confirmarResponsabilidade() ? 1 : 0);
                    cs.setInt(3, operador.idUsuario());
                    cs.execute();
                    return null;
                }
        );
        return buscarPorId(id);
    }

    @PostMapping("/{id}/devolucao")
    public Map<String, Object> registrarDevolucaoEtapa3(
            @PathVariable int id,
            @AuthenticationPrincipal AuthenticatedUser operador
    ) {
        validarPermissaoEmprestimo(id, operador);
        jdbc.execute(
                "{CALL sp_registrar_devolucao(?, ?)}",
                (CallableStatementCallback<Void>) cs -> {
                    cs.setInt(1, id);
                    cs.setInt(2, operador.idUsuario());
                    cs.execute();
                    return null;
                }
        );
        return buscarPorId(id);
    }

    @PostMapping("/{id}/cancelamento")
    public Map<String, Object> cancelarAntesDaRetirada(
            @PathVariable int id,
            @AuthenticationPrincipal AuthenticatedUser operador
    ) {
        validarPermissaoEmprestimo(id, operador);
        jdbc.execute(
                "{CALL sp_cancelar_emprestimo(?, ?)}",
                (CallableStatementCallback<Void>) cs -> {
                    cs.setInt(1, id);
                    cs.setInt(2, operador.idUsuario());
                    cs.execute();
                    return null;
                }
        );
        return buscarPorId(id);
    }

    @GetMapping("/{id}/historico")
    public List<Map<String, Object>> consultarHistorico(
            @PathVariable int id,
            @AuthenticationPrincipal AuthenticatedUser operador
    ) {
        validarPermissaoEmprestimo(id, operador);
        return jdbc.query(
                "SELECT * FROM vw_historico_operacoes WHERE id_emprestimo = ? ORDER BY data_hora ASC, id_historico ASC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idHistorico", rs.getInt("id_historico"));
                    m.put("idEmprestimo", rs.getInt("id_emprestimo"));
                    m.put("operacao", rs.getString("operacao"));
                    Timestamp ts = rs.getTimestamp("data_hora");
                    m.put("dataHora", ts != null ? ts.toLocalDateTime().toString() : null);
                    m.put("dataOperacao", rs.getString("data_operacao"));
                    m.put("horaOperacao", rs.getString("hora_operacao"));
                    m.put("usuarioExecutor", rs.getString("usuario_executor"));
                    m.put("perfilExecutor", rs.getString("perfil_executor"));
                    m.put("usuarioAtivo", rs.getBoolean("usuario_ativo"));
                    return m;
                },
                id
        );
    }

    private void validarPermissaoEmprestimo(int idEmprestimo, AuthenticatedUser operador) {
        List<Integer> donos = jdbc.query(
                "SELECT id_usuario FROM emprestimo WHERE id_emprestimo = ?",
                (rs, i) -> rs.getInt("id_usuario"),
                idEmprestimo
        );
        if (donos.isEmpty()) {
            throw new BusinessException("Emprestimo nao encontrado.", HttpStatus.NOT_FOUND);
        }
        if (operador.isProfessor() && donos.get(0) != operador.idUsuario()) {
            throw new BusinessException("RNF28: Voce so pode operar ou consultar seus proprios emprestimos.", HttpStatus.FORBIDDEN);
        }
    }

    private Map<String, Object> buscarPorId(Integer id) {
        List<Map<String, Object>> rows = jdbc.query(
                "SELECT * FROM vw_detalhes_emprestimos WHERE id_emprestimo = ?",
                (rs, i) -> mapearEmprestimo(rs),
                id
        );
        if (rows.isEmpty()) {
            throw new BusinessException("Emprestimo nao localizado apos operacao.", HttpStatus.NOT_FOUND);
        }
        return rows.get(0);
    }

    private static Map<String, Object> mapearEmprestimo(java.sql.ResultSet rs) throws java.sql.SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("idEmprestimo", rs.getInt("id_emprestimo"));
        m.put("dataEmprestimo", rs.getString("data_emprestimo"));
        m.put("horaSaida", rs.getString("hora_saida"));
        m.put("devolucaoPrevista", rs.getString("devolucao_prevista"));
        Timestamp devReal = rs.getTimestamp("devolucao_real");
        m.put("devolucaoReal", devReal != null ? devReal.toLocalDateTime().toString() : null);
        m.put("retiradaConfirmada", rs.getBoolean("retirada_confirmada"));
        m.put("responsabilidadeConfirmada", rs.getBoolean("responsabilidade_confirmada"));
        m.put("status", rs.getString("status"));
        m.put("idProfessor", rs.getInt("id_professor"));
        m.put("professor", rs.getString("professor"));
        m.put("professorEmail", rs.getString("professor_email"));
        m.put("idEquipamento", rs.getInt("id_equipamento"));
        m.put("equipamentoIdentificacao", rs.getString("equipamento_identificacao"));
        m.put("idTipo", rs.getInt("id_tipo"));
        m.put("tipoEquipamento", rs.getString("tipo_equipamento"));
        m.put("equipamento", rs.getString("equipamento"));
        m.put("idSala", rs.getInt("id_sala"));
        m.put("sala", rs.getString("sala"));
        m.put("idDisciplina", rs.getInt("id_disciplina"));
        m.put("disciplinaCodigo", rs.getString("disciplina_codigo"));
        m.put("disciplina", rs.getString("disciplina"));
        m.put("atrasado", rs.getBoolean("atrasado"));
        return m;
    }
}
