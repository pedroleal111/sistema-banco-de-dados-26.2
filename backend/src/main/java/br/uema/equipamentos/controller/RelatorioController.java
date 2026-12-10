package br.uema.equipamentos.controller;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/relatorios")
public class RelatorioController {

    private final JdbcTemplate jdbc;

    public RelatorioController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // RF 13 + RF 11: Disponibilidade por tipo de equipamento e alerta de indisponibilidade
    @GetMapping("/disponibilidade")
    public List<Map<String, Object>> disponibilidadePorTipo() {
        return jdbc.query(
                "SELECT * FROM vw_disponibilidade_por_tipo ORDER BY tipo_equipamento ASC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idTipo", rs.getInt("id_tipo"));
                    m.put("tipoEquipamento", rs.getString("tipo_equipamento"));
                    m.put("descricao", rs.getString("descricao"));
                    m.put("totalUnidades", rs.getInt("total_unidades"));
                    m.put("disponiveis", rs.getInt("disponiveis"));
                    m.put("reservadas", rs.getInt("reservadas"));
                    m.put("emprestadas", rs.getInt("emprestadas"));
                    m.put("emManutencao", rs.getInt("em_manutencao"));
                    m.put("inativas", rs.getInt("inativas"));
                    m.put("alertaIndisponibilidade", rs.getBoolean("alerta_indisponibilidade"));
                    return m;
                }
        );
    }

    // RF 14: Equipamentos em manutenção
    @GetMapping("/manutencao")
    public List<Map<String, Object>> equipamentosEmManutencao() {
        return jdbc.query(
                "SELECT * FROM vw_equipamentos_manutencao ORDER BY tipo_equipamento ASC, identificacao ASC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idEquipamento", rs.getInt("id_equipamento"));
                    m.put("idTipo", rs.getInt("id_tipo"));
                    m.put("tipoEquipamento", rs.getString("tipo_equipamento"));
                    m.put("identificacao", rs.getString("identificacao"));
                    m.put("status", rs.getString("status"));
                    return m;
                }
        );
    }

    // RF 15: Relatório de empréstimos ativos (PENDENTE ou RETIRADO)
    @GetMapping("/ativos")
    public List<Map<String, Object>> emprestimosAtivos() {
        return jdbc.query(
                "SELECT * FROM vw_emprestimos_ativos ORDER BY data_emprestimo ASC, hora_saida ASC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idEmprestimo", rs.getInt("id_emprestimo"));
                    m.put("dataEmprestimo", rs.getString("data_emprestimo"));
                    m.put("professor", rs.getString("professor"));
                    m.put("equipamento", rs.getString("equipamento"));
                    m.put("sala", rs.getString("sala"));
                    m.put("disciplinaCodigo", rs.getString("disciplina_codigo"));
                    m.put("disciplina", rs.getString("disciplina"));
                    m.put("horaSaida", rs.getString("hora_saida"));
                    m.put("devolucaoPrevista", rs.getString("devolucao_prevista"));
                    m.put("status", rs.getString("status"));
                    m.put("atrasado", rs.getBoolean("atrasado"));
                    return m;
                }
        );
    }

    // RF 16: Relatório de empréstimos atrasados
    @GetMapping("/atrasados")
    public List<Map<String, Object>> emprestimosAtrasados() {
        return jdbc.query(
                "SELECT * FROM vw_emprestimos_atrasados ORDER BY minutos_atraso DESC",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idEmprestimo", rs.getInt("id_emprestimo"));
                    m.put("dataEmprestimo", rs.getString("data_emprestimo"));
                    m.put("professor", rs.getString("professor"));
                    m.put("professorEmail", rs.getString("professor_email"));
                    m.put("equipamento", rs.getString("equipamento"));
                    m.put("sala", rs.getString("sala"));
                    m.put("disciplinaCodigo", rs.getString("disciplina_codigo"));
                    m.put("disciplina", rs.getString("disciplina"));
                    m.put("horaSaida", rs.getString("hora_saida"));
                    m.put("devolucaoPrevista", rs.getString("devolucao_prevista"));
                    m.put("minutosAtraso", rs.getLong("minutos_atraso"));
                    return m;
                }
        );
    }

    // RF 17: Relatório de empréstimos por período (Stored Procedure)
    @GetMapping("/periodo")
    public List<Map<String, Object>> emprestimosPorPeriodo(
            @RequestParam(required = false) LocalDate inicio,
            @RequestParam(required = false) LocalDate fim
    ) {
        LocalDate dtFim = fim != null ? fim : LocalDate.now();
        LocalDate dtIni = inicio != null ? inicio : dtFim.minusDays(30);
        return jdbc.query(
                "{CALL sp_relatorio_emprestimos_periodo(?, ?)}",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idEmprestimo", rs.getInt("id_emprestimo"));
                    m.put("dataEmprestimo", rs.getString("data_emprestimo"));
                    m.put("professor", rs.getString("professor"));
                    m.put("equipamento", rs.getString("equipamento"));
                    m.put("disciplinaCodigo", rs.getString("disciplina_codigo"));
                    m.put("disciplina", rs.getString("disciplina"));
                    m.put("sala", rs.getString("sala"));
                    m.put("horaSaida", rs.getString("hora_saida"));
                    m.put("devolucaoPrevista", rs.getString("devolucao_prevista"));
                    Timestamp devReal = rs.getTimestamp("devolucao_real");
                    m.put("devolucaoReal", devReal != null ? devReal.toLocalDateTime().toString() : null);
                    m.put("situacao", rs.getString("situacao"));
                    m.put("emAtraso", rs.getBoolean("em_atraso"));
                    return m;
                },
                Date.valueOf(dtIni),
                Date.valueOf(dtFim)
        );
    }

    // RF 18: Relatório de empréstimos por professor no período (Stored Procedure)
    @GetMapping("/por-professor")
    public List<Map<String, Object>> emprestimosPorProfessor(
            @RequestParam(required = false) LocalDate inicio,
            @RequestParam(required = false) LocalDate fim
    ) {
        LocalDate dtFim = fim != null ? fim : LocalDate.now();
        LocalDate dtIni = inicio != null ? inicio : dtFim.minusDays(30);
        return jdbc.query(
                "{CALL sp_relatorio_emprestimos_professor(?, ?)}",
                (rs, i) -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("idProfessor", rs.getInt("id_professor"));
                    m.put("professor", rs.getString("professor"));
                    m.put("email", rs.getString("email"));
                    m.put("ativo", rs.getBoolean("ativo"));
                    m.put("quantidadeEmprestimos", rs.getInt("quantidade_emprestimos"));
                    m.put("devolucoesAposPrevisto", rs.getInt("devolucoes_apos_previsto"));
                    m.put("atrasosEmAberto", rs.getInt("atrasos_em_aberto"));
                    m.put("quantidadeCancelados", rs.getInt("quantidade_cancelados"));
                    return m;
                },
                Date.valueOf(dtIni),
                Date.valueOf(dtFim)
        );
    }
}
