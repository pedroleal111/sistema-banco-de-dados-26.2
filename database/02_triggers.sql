SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

DROP TRIGGER IF EXISTS `trg_equipamento_before_update`;
DROP TRIGGER IF EXISTS `trg_equipamento_before_delete`;
DROP TRIGGER IF EXISTS `trg_emprestimo_before_update`;
DROP TRIGGER IF EXISTS `trg_historico_before_delete`;

DELIMITER $$

-- Protege mudanças de status do equipamento fora do fluxo de empréstimo
CREATE TRIGGER `trg_equipamento_before_update`
BEFORE UPDATE ON `equipamento`
FOR EACH ROW
BEGIN
  IF OLD.status IN ('RESERVADO', 'EMPRESTADO')
     AND NEW.status IN ('MANUTENCAO', 'INATIVO') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Equipamento reservado ou emprestado não pode ir para manutenção nem ser inativado.';
  END IF;

  IF IFNULL(@fluxo_emprestimo, 0) <> 1 AND OLD.status <> NEW.status THEN
    IF NEW.status IN ('RESERVADO', 'EMPRESTADO')
       OR OLD.status IN ('RESERVADO', 'EMPRESTADO') THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Os status reservado e emprestado são controlados automaticamente pelos empréstimos.';
    END IF;
  END IF;
END$$

-- Impede exclusão de unidade que já tenha histórico de empréstimo
CREATE TRIGGER `trg_equipamento_before_delete`
BEFORE DELETE ON `equipamento`
FOR EACH ROW
BEGIN
  DECLARE v_qtd_emprestimos INT DEFAULT 0;

  IF OLD.status IN ('RESERVADO', 'EMPRESTADO') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Equipamento reservado ou em uso não pode ser removido.';
  END IF;

  SELECT COUNT(*) INTO v_qtd_emprestimos
    FROM `emprestimo`
   WHERE `id_equipamento` = OLD.id_equipamento;

  IF v_qtd_emprestimos > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Equipamento que já foi emprestado não pode ser removido, apenas inativado.';
  END IF;
END$$

-- Valida transições de status do empréstimo
CREATE TRIGGER `trg_emprestimo_before_update`
BEFORE UPDATE ON `emprestimo`
FOR EACH ROW
BEGIN
  IF OLD.status IN ('FINALIZADO', 'CANCELADO') AND NEW.status <> OLD.status THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Empréstimo já encerrado não pode ter o status alterado.';
  END IF;

  IF OLD.status = 'RETIRADO' AND NEW.status = 'CANCELADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Empréstimo já retirado não pode ser cancelado; registre a devolução.';
  END IF;

  IF OLD.status = 'PENDENTE' AND NEW.status = 'FINALIZADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Confirme a retirada do equipamento antes de registrar a devolução.';
  END IF;

  IF NEW.status = 'RETIRADO'
     AND (NEW.retirada_confirmada <> 1 OR NEW.responsabilidade_confirmada <> 1) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A retirada exige a confirmação de responsabilidade pelo equipamento.';
  END IF;

  IF NEW.status = 'FINALIZADO' AND NEW.devolucao_real IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Informe a data e a hora de devolução para finalizar o empréstimo.';
  END IF;
END$$

-- Mantém os registros do histórico por pelo menos 1 ano
CREATE TRIGGER `trg_historico_before_delete`
BEFORE DELETE ON `historico_emprestimo`
FOR EACH ROW
BEGIN
  IF OLD.data_hora >= DATE_SUB(NOW(), INTERVAL 1 YEAR) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Registros de histórico com menos de 1 ano não podem ser apagados.';
  END IF;
END$$

DELIMITER ;
