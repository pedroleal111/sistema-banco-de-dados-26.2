SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

DROP PROCEDURE IF EXISTS `sp_registrar_emprestimo`;
DROP PROCEDURE IF EXISTS `sp_confirmar_retirada`;
DROP PROCEDURE IF EXISTS `sp_registrar_devolucao`;
DROP PROCEDURE IF EXISTS `sp_cancelar_emprestimo`;
DROP PROCEDURE IF EXISTS `sp_relatorio_emprestimos_periodo`;
DROP PROCEDURE IF EXISTS `sp_relatorio_emprestimos_professor`;

DELIMITER $$

-- Reserva uma unidade disponível do tipo solicitado usando lock de linha (FOR UPDATE)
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
      SET MESSAGE_TEXT = 'O horário de devolução prevista deve ser posterior ao horário de saída.';
  END IF;

  START TRANSACTION;

  SELECT `ativo` INTO v_prof_ativo
    FROM `usuario`
   WHERE `id_usuario` = p_id_professor
   LIMIT 1;

  IF v_prof_ativo IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Professor responsável não encontrado.';
  END IF;

  IF v_prof_ativo <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Usuário desativado não pode registrar empréstimos.';
  END IF;

  SELECT `ativo` INTO v_oper_ativo
    FROM `usuario`
   WHERE `id_usuario` = p_id_operador
   LIMIT 1;

  IF v_oper_ativo IS NULL OR v_oper_ativo <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Operador inválido ou desativado.';
  END IF;

  SELECT `ativa` INTO v_sala_ativa
    FROM `sala`
   WHERE `id_sala` = p_id_sala
   LIMIT 1;

  IF v_sala_ativa IS NULL OR v_sala_ativa <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A sala selecionada não existe ou está inativa.';
  END IF;

  SELECT COUNT(*) INTO v_disc_existe
    FROM `disciplina`
   WHERE `id_disciplina` = p_id_disciplina;

  IF v_disc_existe = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Disciplina não encontrada.';
  END IF;

  SELECT COUNT(*) INTO v_tipo_existe
    FROM `tipo_equipamento`
   WHERE `id_tipo` = p_id_tipo;

  IF v_tipo_existe = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tipo de equipamento não encontrado.';
  END IF;

  SELECT `id_equipamento` INTO v_id_equip
    FROM `equipamento`
   WHERE `id_tipo` = p_id_tipo
     AND `status` = 'DISPONIVEL'
   ORDER BY `id_equipamento` ASC
   LIMIT 1
   FOR UPDATE;

  IF v_id_equip IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Não há nenhuma unidade disponível para o tipo de equipamento escolhido.';
  END IF;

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

  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'RESERVADO'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'REGISTRO', NOW());

  COMMIT;
END$$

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
      SET MESSAGE_TEXT = 'É necessário confirmar a responsabilidade pelo equipamento na retirada.';
  END IF;

  START TRANSACTION;

  SELECT `status`, `id_equipamento`
    INTO v_status_emp, v_id_equip
    FROM `emprestimo`
   WHERE `id_emprestimo` = p_id_emprestimo
   FOR UPDATE;

  IF v_status_emp IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Empréstimo não encontrado.';
  END IF;

  IF v_status_emp <> 'PENDENTE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Apenas empréstimos pendentes podem ser retirados.';
  END IF;

  UPDATE `emprestimo`
     SET `retirada_confirmada` = 1,
         `responsabilidade_confirmada` = 1,
         `status` = 'RETIRADO'
   WHERE `id_emprestimo` = p_id_emprestimo;

  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'EMPRESTADO'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'RETIRADA', NOW());

  COMMIT;
END$$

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
      SET MESSAGE_TEXT = 'Empréstimo não encontrado.';
  END IF;

  IF v_status_emp <> 'RETIRADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Apenas empréstimos em uso podem ser devolvidos.';
  END IF;

  SET v_agora = NOW();

  UPDATE `emprestimo`
     SET `devolucao_real` = v_agora,
         `status` = 'FINALIZADO'
   WHERE `id_emprestimo` = p_id_emprestimo;

  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'DISPONIVEL'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'DEVOLUCAO', v_agora);

  COMMIT;
END$$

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
      SET MESSAGE_TEXT = 'Empréstimo não encontrado.';
  END IF;

  IF v_status_emp = 'RETIRADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Empréstimo já retirado não pode ser cancelado; registre a devolução.';
  END IF;

  IF v_status_emp <> 'PENDENTE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Apenas empréstimos pendentes podem ser cancelados.';
  END IF;

  UPDATE `emprestimo`
     SET `status` = 'CANCELADO'
   WHERE `id_emprestimo` = p_id_emprestimo;

  SET @fluxo_emprestimo = 1;
  UPDATE `equipamento`
     SET `status` = 'DISPONIVEL'
   WHERE `id_equipamento` = v_id_equip;
  SET @fluxo_emprestimo = NULL;

  INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`)
  VALUES (p_id_emprestimo, p_id_operador, 'CANCELAMENTO', NOW());

  COMMIT;
END$$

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
