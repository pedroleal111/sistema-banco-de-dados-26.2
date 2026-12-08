-- ============================================================================
-- Sistema de Gerenciamento de Empréstimo de Equipamentos (UEMA)
-- Script 03: Stored Procedures Transacionais e Controle de Concorrência
-- ============================================================================
-- Todas as etapas do empréstimo rodam em transações ACID com bloqueio pessimista
-- (`SELECT ... FOR UPDATE`), garantindo consistência em acessos simultâneos
-- à última unidade disponível (RNF 20 e RNF 21), atualização automática do
-- equipamento (RF 10) e gravação automática no histórico (RF 12).
-- ============================================================================

SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

DROP PROCEDURE IF EXISTS `sp_registrar_emprestimo`;
DROP PROCEDURE IF EXISTS `sp_confirmar_retirada`;
DROP PROCEDURE IF EXISTS `sp_registrar_devolucao`;
DROP PROCEDURE IF EXISTS `sp_cancelar_emprestimo`;
DROP PROCEDURE IF EXISTS `sp_relatorio_emprestimos_periodo`;
DROP PROCEDURE IF EXISTS `sp_relatorio_emprestimos_professor`;

DELIMITER $$

-- ----------------------------------------------------------------------------
-- Procedure 1: Etapa 1 - Registro do Empréstimo (RF 08, RF 10, RF 11, RF 12, RNF 21)
-- Seleciona automaticamente uma unidade DISPONIVEL do tipo solicitado com
-- bloqueio de linha `FOR UPDATE`. Se dois professores tentarem reservar a
-- última unidade simultaneamente, o segundo aguarda o lock e recebe recusa limpa.
-- ----------------------------------------------------------------------------
CREATE PROCEDURE `sp_registrar_emprestimo`(
  IN  p_id_professor       INT,
  IN  p_id_tipo            INT,
  IN  p_id_disciplina      INT,
  IN  p_id_sala            INT,
  IN  p_data_emprestimo    DATE,
  IN  p_hora_saida         TIME,
  IN  p_devolucao_prevista TIME,
  IN  p_id_operador        INT,
  OUT p_id_emprestimo      INT,
  OUT p_id_equipamento     INT
)
BEGIN
  DECLARE v_prof_ativo   TINYINT(1);
  DECLARE v_oper_ativo   TINYINT(1);
  DECLARE v_sala_ativa   TINYINT(1);
  DECLARE v_tipo_existe  INT DEFAULT 0;
  DECLARE v_disc_existe  INT DEFAULT 0;
  DECLARE v_id_equip     INT DEFAULT NULL;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET @fluxo_emprestimo = NULL;
    ROLLBACK;
    RESIGNAL;
  END;

  IF p_devolucao_prevista <= p_hora_saida THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: O horario de devolucao prevista deve ser posterior ao horario de saida.';
  END IF;

  START TRANSACTION;

  -- Valida professor responsável
  SELECT `ativo` INTO v_prof_ativo
    FROM `usuario`
   WHERE `id_usuario` = p_id_professor
   LIMIT 1;

  IF v_prof_ativo IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Usuario responsavel pelo emprestimo nao encontrado.';
  END IF;

  IF v_prof_ativo <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF01: Usuario desativado nao pode registrar emprestimos.';
  END IF;

  -- Valida operador que executa a ação
  SELECT `ativo` INTO v_oper_ativo
    FROM `usuario`
   WHERE `id_usuario` = p_id_operador
   LIMIT 1;

  IF v_oper_ativo IS NULL OR v_oper_ativo <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF01: Operador invalido ou desativado.';
  END IF;

  -- Valida sala ativa
  SELECT `ativa` INTO v_sala_ativa
    FROM `sala`
   WHERE `id_sala` = p_id_sala
   LIMIT 1;

  IF v_sala_ativa IS NULL OR v_sala_ativa <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF03: A sala informada nao existe ou esta inativa.';
  END IF;

  -- Valida disciplina
  SELECT COUNT(*) INTO v_disc_existe
    FROM `disciplina`
   WHERE `id_disciplina` = p_id_disciplina;

  IF v_disc_existe = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF04: Disciplina informada nao encontrada.';
  END IF;

  -- Valida tipo de equipamento
  SELECT COUNT(*) INTO v_tipo_existe
    FROM `tipo_equipamento`
   WHERE `id_tipo` = p_id_tipo;

  IF v_tipo_existe = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF05: Tipo de equipamento informado nao encontrado.';
  END IF;

  -- RNF 21: Bloqueio pessimista (FOR UPDATE) na unidade disponível do tipo solicitado
  SELECT `id_equipamento` INTO v_id_equip
    FROM `equipamento`
   WHERE `id_tipo` = p_id_tipo
     AND `status` = 'DISPONIVEL'
   ORDER BY `id_equipamento` ASC
   LIMIT 1
   FOR UPDATE;

  IF v_id_equip IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF11: Indisponibilidade — nao ha nenhuma unidade disponivel para o tipo de equipamento solicitado.';
  END IF;

  -- Insere o empréstimo como PENDENTE
  INSERT INTO `emprestimo` (
    `id_usuario`,
    `id_equipamento`,
    `id_disciplina`,
    `id_sala`,
    `data_emprestimo`,
    `hora_saida`,
    `devolucao_prevista`,
    `retirada_confirmada`,
    `responsabilidade_confirmada`,
    `status`
  ) VALUES (
    p_id_professor,
    v_id_equip,
    p_id_disciplina,
    p_id_sala,
    p_data_emprestimo,
    p_hora_saida,
    p_devolucao_prevista,
    0,
    0,
    'PENDENTE'
  );

  SET p_id_emprestimo = LAST_INSERT_ID();
  SET p_id_equipamento = v_id_equip;

  -- RF 10: Atualiza automaticamente o equipamento para RESERVADO
  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'RESERVADO'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  -- RF 12: Registra operação automaticamente no histórico
  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'REGISTRO', NOW());

  COMMIT;
END$$

-- ----------------------------------------------------------------------------
-- Procedure 2: Etapa 2 - Retirada do Equipamento (RF 08, RF 10, RF 12)
-- ----------------------------------------------------------------------------
CREATE PROCEDURE `sp_confirmar_retirada`(
  IN p_id_emprestimo              INT,
  IN p_confirmar_responsabilidade TINYINT(1),
  IN p_id_operador                INT
)
BEGIN
  DECLARE v_status_emp VARCHAR(20);
  DECLARE v_id_equip   INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET @fluxo_emprestimo = NULL;
    ROLLBACK;
    RESIGNAL;
  END;

  IF IFNULL(p_confirmar_responsabilidade, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: E obrigatorio confirmar a responsabilidade pelo equipamento no ato da retirada.';
  END IF;

  START TRANSACTION;

  SELECT `status`, `id_equipamento`
    INTO v_status_emp, v_id_equip
    FROM `emprestimo`
   WHERE `id_emprestimo` = p_id_emprestimo
   FOR UPDATE;

  IF v_status_emp IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Emprestimo nao encontrado.';
  END IF;

  IF v_status_emp <> 'PENDENTE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: Apenas emprestimos com status PENDENTE podem ser retirados.';
  END IF;

  UPDATE `emprestimo`
     SET `retirada_confirmada` = 1,
         `responsabilidade_confirmada` = 1,
         `status` = 'RETIRADO'
   WHERE `id_emprestimo` = p_id_emprestimo;

  -- RF 10: Equipamento passa automaticamente para EMPRESTADO
  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'EMPRESTADO'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  -- RF 12: Registra operação no histórico
  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'RETIRADA', NOW());

  COMMIT;
END$$

-- ----------------------------------------------------------------------------
-- Procedure 3: Etapa 3 - Devolução do Equipamento (RF 08, RF 10, RF 12)
-- ----------------------------------------------------------------------------
CREATE PROCEDURE `sp_registrar_devolucao`(
  IN p_id_emprestimo INT,
  IN p_id_operador   INT
)
BEGIN
  DECLARE v_status_emp VARCHAR(20);
  DECLARE v_id_equip   INT;
  DECLARE v_agora      DATETIME;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET @fluxo_emprestimo = NULL;
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT `status`, `id_equipamento`
    INTO v_status_emp, v_id_equip
    FROM `emprestimo`
   WHERE `id_emprestimo` = p_id_emprestimo
   FOR UPDATE;

  IF v_status_emp IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Emprestimo nao encontrado.';
  END IF;

  IF v_status_emp <> 'RETIRADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: Apenas emprestimos com status RETIRADO podem registrar devolucao.';
  END IF;

  SET v_agora = NOW();

  UPDATE `emprestimo`
     SET `devolucao_real` = v_agora,
         `status` = 'FINALIZADO'
   WHERE `id_emprestimo` = p_id_emprestimo;

  -- RF 10: Equipamento volta automaticamente para DISPONIVEL
  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'DISPONIVEL'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  -- RF 12: Registra operação no histórico
  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'DEVOLUCAO', v_agora);

  COMMIT;
END$$

-- ----------------------------------------------------------------------------
-- Procedure 4: Cancelamento antes da retirada (RF 09, RF 10, RF 12)
-- ----------------------------------------------------------------------------
CREATE PROCEDURE `sp_cancelar_emprestimo`(
  IN p_id_emprestimo INT,
  IN p_id_operador   INT
)
BEGIN
  DECLARE v_status_emp VARCHAR(20);
  DECLARE v_id_equip   INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET @fluxo_emprestimo = NULL;
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT `status`, `id_equipamento`
    INTO v_status_emp, v_id_equip
    FROM `emprestimo`
   WHERE `id_emprestimo` = p_id_emprestimo
   FOR UPDATE;

  IF v_status_emp IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Emprestimo nao encontrado.';
  END IF;

  IF v_status_emp = 'RETIRADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF09: Um emprestimo ja retirado nao pode ser cancelado; o encerramento deve ser feito pela devolucao.';
  END IF;

  IF v_status_emp <> 'PENDENTE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF09: Apenas emprestimos pendentes (nao retirados) podem ser cancelados.';
  END IF;

  UPDATE `emprestimo`
     SET `status` = 'CANCELADO'
   WHERE `id_emprestimo` = p_id_emprestimo;

  -- RF 09 / RF 10: Equipamento reservado volta a ficar DISPONIVEL
  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'DISPONIVEL'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  -- RF 12: Registra operação no histórico
  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'CANCELAMENTO', NOW());

  COMMIT;
END$$

-- ----------------------------------------------------------------------------
-- Procedure 5: Relatório de empréstimos por período (RF 17)
-- ----------------------------------------------------------------------------
CREATE PROCEDURE `sp_relatorio_emprestimos_periodo`(
  IN p_data_inicio DATE,
  IN p_data_fim    DATE
)
BEGIN
  SELECT
    e.id_emprestimo,
    e.data_emprestimo,
    u.id_usuario AS id_professor,
    u.nome AS professor,
    te.nome AS tipo_equipamento,
    eq.identificacao AS equipamento_identificacao,
    CONCAT(te.nome, ' (', eq.identificacao, ')') AS equipamento,
    d.codigo AS disciplina_codigo,
    d.nome AS disciplina,
    s.nome AS sala,
    e.hora_saida,
    e.devolucao_prevista,
    e.devolucao_real,
    e.status AS situacao,
    CASE
      WHEN e.status = 'FINALIZADO'
           AND e.devolucao_real > TIMESTAMP(e.data_emprestimo, e.devolucao_prevista) THEN 1
      WHEN e.status = 'RETIRADO'
           AND NOW() > TIMESTAMP(e.data_emprestimo, e.devolucao_prevista) THEN 1
      ELSE 0
    END AS em_atraso
  FROM `emprestimo` e
  INNER JOIN `usuario` u           ON u.id_usuario = e.id_usuario
  INNER JOIN `equipamento` eq      ON eq.id_equipamento = e.id_equipamento
  INNER JOIN `tipo_equipamento` te ON te.id_tipo = eq.id_tipo
  INNER JOIN `disciplina` d        ON d.id_disciplina = e.id_disciplina
  INNER JOIN `sala` s              ON s.id_sala = e.id_sala
  WHERE e.data_emprestimo BETWEEN p_data_inicio AND p_data_fim
  ORDER BY e.data_emprestimo DESC, e.hora_saida DESC, e.id_emprestimo DESC;
END$$

-- ----------------------------------------------------------------------------
-- Procedure 6: Relatório de empréstimos por professor em um período (RF 18)
-- Exibe, para cada professor no período, a quantidade de empréstimos realizados
-- e a quantidade de devoluções feitas após o horário previsto.
-- ----------------------------------------------------------------------------
CREATE PROCEDURE `sp_relatorio_emprestimos_professor`(
  IN p_data_inicio DATE,
  IN p_data_fim    DATE
)
BEGIN
  SELECT
    u.id_usuario AS id_professor,
    u.nome AS professor,
    u.email,
    u.ativo,
    COALESCE(SUM(CASE WHEN e.id_emprestimo IS NOT NULL AND e.status <> 'CANCELADO' THEN 1 ELSE 0 END), 0) AS quantidade_emprestimos,
    COALESCE(SUM(CASE WHEN e.status = 'FINALIZADO' AND e.devolucao_real > TIMESTAMP(e.data_emprestimo, e.devolucao_prevista) THEN 1 ELSE 0 END), 0) AS devolucoes_apos_previsto,
    COALESCE(SUM(CASE WHEN e.status = 'RETIRADO' AND NOW() > TIMESTAMP(e.data_emprestimo, e.devolucao_prevista) THEN 1 ELSE 0 END), 0) AS atrasos_em_aberto,
    COALESCE(SUM(CASE WHEN e.status = 'CANCELADO' THEN 1 ELSE 0 END), 0) AS quantidade_cancelados
  FROM `usuario` u
  LEFT JOIN `emprestimo` e
    ON e.id_usuario = u.id_usuario
   AND e.data_emprestimo BETWEEN p_data_inicio AND p_data_fim
  WHERE u.perfil = 'PROFESSOR'
  GROUP BY u.id_usuario, u.nome, u.email, u.ativo
  ORDER BY quantidade_emprestimos DESC, u.nome ASC;
END$$

DELIMITER ;
