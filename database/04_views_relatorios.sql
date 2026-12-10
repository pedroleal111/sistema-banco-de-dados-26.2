SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

-- Quantitativo de unidades por categoria de equipamento
CREATE OR REPLACE VIEW `vw_disponibilidade_por_tipo` AS
SELECT
  te.id_tipo,
  te.nome AS tipo_equipamento,
  te.descricao,
  COUNT(eq.id_equipamento) AS total_unidades,
  COALESCE(SUM(CASE WHEN eq.status = 'DISPONIVEL' THEN 1 ELSE 0 END), 0) AS disponiveis,
  COALESCE(SUM(CASE WHEN eq.status = 'RESERVADO'  THEN 1 ELSE 0 END), 0) AS reservadas,
  COALESCE(SUM(CASE WHEN eq.status = 'EMPRESTADO' THEN 1 ELSE 0 END), 0) AS emprestadas,
  COALESCE(SUM(CASE WHEN eq.status = 'MANUTENCAO' THEN 1 ELSE 0 END), 0) AS em_manutencao,
  COALESCE(SUM(CASE WHEN eq.status = 'INATIVO'    THEN 1 ELSE 0 END), 0) AS inativas,
  CASE
    WHEN COALESCE(SUM(CASE WHEN eq.status = 'DISPONIVEL' THEN 1 ELSE 0 END), 0) = 0 THEN 1
    ELSE 0
  END AS alerta_indisponibilidade
FROM `tipo_equipamento` te
LEFT JOIN `equipamento` eq ON eq.id_tipo = te.id_tipo
GROUP BY te.id_tipo, te.nome, te.descricao;

CREATE OR REPLACE VIEW `vw_equipamentos_manutencao` AS
SELECT
  eq.id_equipamento,
  te.id_tipo,
  te.nome AS tipo_equipamento,
  eq.identificacao,
  eq.status
FROM `equipamento` eq
INNER JOIN `tipo_equipamento` te ON te.id_tipo = eq.id_tipo
WHERE eq.status = 'MANUTENCAO';

CREATE OR REPLACE VIEW `vw_detalhes_emprestimos` AS
SELECT
  e.id_emprestimo,
  e.data_emprestimo,
  e.hora_saida,
  e.devolucao_prevista,
  e.devolucao_real,
  e.retirada_confirmada,
  e.responsabilidade_confirmada,
  e.status,
  u.id_usuario AS id_professor,
  u.nome AS professor,
  u.email AS professor_email,
  eq.id_equipamento,
  eq.identificacao AS equipamento_identificacao,
  te.id_tipo,
  te.nome AS tipo_equipamento,
  CONCAT(te.nome, ' (', eq.identificacao, ')') AS equipamento,
  s.id_sala,
  s.nome AS sala,
  d.id_disciplina,
  d.codigo AS disciplina_codigo,
  d.nome AS disciplina,
  CASE
    WHEN e.status = 'RETIRADO'
         AND NOW() > TIMESTAMP(e.data_emprestimo, e.devolucao_prevista) THEN 1
    WHEN e.status = 'FINALIZADO'
         AND e.devolucao_real > TIMESTAMP(e.data_emprestimo, e.devolucao_prevista) THEN 1
    ELSE 0
  END AS atrasado
FROM `emprestimo` e
INNER JOIN `usuario` u           ON u.id_usuario = e.id_usuario
INNER JOIN `equipamento` eq      ON eq.id_equipamento = e.id_equipamento
INNER JOIN `tipo_equipamento` te ON te.id_tipo = eq.id_tipo
INNER JOIN `sala` s              ON s.id_sala = e.id_sala
INNER JOIN `disciplina` d        ON d.id_disciplina = e.id_disciplina;

CREATE OR REPLACE VIEW `vw_emprestimos_ativos` AS
SELECT
  id_emprestimo,
  data_emprestimo,
  id_professor,
  professor,
  tipo_equipamento,
  equipamento_identificacao,
  equipamento,
  sala,
  disciplina_codigo,
  disciplina,
  hora_saida,
  devolucao_prevista,
  status,
  atrasado
FROM `vw_detalhes_emprestimos`
WHERE status IN ('PENDENTE', 'RETIRADO');

CREATE OR REPLACE VIEW `vw_emprestimos_atrasados` AS
SELECT
  id_emprestimo,
  data_emprestimo,
  id_professor,
  professor,
  professor_email,
  tipo_equipamento,
  equipamento_identificacao,
  equipamento,
  sala,
  disciplina_codigo,
  disciplina,
  hora_saida,
  devolucao_prevista,
  TIMESTAMPDIFF(MINUTE, TIMESTAMP(data_emprestimo, devolucao_prevista), NOW()) AS minutos_atraso
FROM `vw_detalhes_emprestimos`
WHERE status = 'RETIRADO'
  AND NOW() > TIMESTAMP(data_emprestimo, devolucao_prevista);

CREATE OR REPLACE VIEW `vw_historico_operacoes` AS
SELECT
  h.id_historico,
  h.id_emprestimo,
  h.operacao,
  h.data_hora,
  DATE(h.data_hora) AS data_operacao,
  TIME(h.data_hora) AS hora_operacao,
  u.id_usuario,
  u.nome AS usuario_executor,
  u.perfil AS perfil_executor,
  u.ativo AS usuario_ativo
FROM `historico_emprestimo` h
INNER JOIN `usuario` u ON u.id_usuario = h.id_usuario;
