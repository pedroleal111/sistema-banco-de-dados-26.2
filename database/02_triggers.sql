-- ============================================================================
-- Sistema de Gerenciamento de Empréstimo de Equipamentos (UEMA)
-- Script 02: Triggers de Integridade e Regras de Negócio no SGBD
-- ============================================================================

SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

DROP TRIGGER IF EXISTS `trg_equipamento_before_update`;
DROP TRIGGER IF EXISTS `trg_equipamento_before_delete`;
DROP TRIGGER IF EXISTS `trg_emprestimo_before_update`;
DROP TRIGGER IF EXISTS `trg_historico_before_delete`;

DELIMITER $$

-- ----------------------------------------------------------------------------
-- Trigger 1: Controle rígido do status do equipamento (RF 07 e RF 10)
-- * RF 07: Um equipamento só pode ser enviado para manutenção ou inativado se
--   NÃO estiver reservado nem emprestado.
-- * RF 10: As transições envolvendo RESERVADO e EMPRESTADO devem ocorrer
--   exclusivamente pelo fluxo transacional de empréstimo (@fluxo_emprestimo = 1).
-- ----------------------------------------------------------------------------
CREATE TRIGGER `trg_equipamento_before_update`
BEFORE UPDATE ON `equipamento`
FOR EACH ROW
BEGIN
  -- RF 07: Bloqueia envio para manutenção ou inativação quando em uso/reservado
  IF OLD.status IN ('RESERVADO', 'EMPRESTADO')
     AND NEW.status IN ('MANUTENCAO', 'INATIVO') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF07: Equipamento reservado ou emprestado nao pode ser colocado em manutencao nem inativado.';
  END IF;

  -- RF 10: Impede alteração manual direta para/de RESERVADO ou EMPRESTADO fora das procedures
  IF IFNULL(@fluxo_emprestimo, 0) <> 1 AND OLD.status <> NEW.status THEN
    IF NEW.status IN ('RESERVADO', 'EMPRESTADO')
       OR OLD.status IN ('RESERVADO', 'EMPRESTADO') THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'RF10: Os status RESERVADO e EMPRESTADO sao alterados automaticamente pelas operacoes de emprestimo.';
    END IF;
  END IF;
END$$

-- ----------------------------------------------------------------------------
-- Trigger 2: Mensagem clara ao tentar remover equipamento já emprestado (RF 06)
-- ----------------------------------------------------------------------------
CREATE TRIGGER `trg_equipamento_before_delete`
BEFORE DELETE ON `equipamento`
FOR EACH ROW
BEGIN
  DECLARE v_qtd_emprestimos INT DEFAULT 0;

  IF OLD.status IN ('RESERVADO', 'EMPRESTADO') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF06: Equipamento atualmente reservado ou emprestado nao pode ser removido.';
  END IF;

  SELECT COUNT(*) INTO v_qtd_emprestimos
    FROM `emprestimo`
   WHERE `id_equipamento` = OLD.id_equipamento;

  IF v_qtd_emprestimos > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF06: Um equipamento que ja foi emprestado nao pode ser removido, apenas inativado.';
  END IF;
END$$

-- ----------------------------------------------------------------------------
-- Trigger 3: Máquina de estados do empréstimo (RF 08 e RF 09)
-- * Empréstimos FINALIZADOS ou CANCELADOS não podem mais mudar de status.
-- * RF 09: Um empréstimo já RETIRADO não pode ser CANCELADO (apenas FINALIZADO).
-- * RF 08 (Etapa 2): Para passar a RETIRADO, retirada e responsabilidade
--   precisam estar confirmadas.
-- * RF 08 (Etapa 3): Para passar a FINALIZADO, exige ter passado por RETIRADO
--   e possuir data/hora real de devolução.
-- ----------------------------------------------------------------------------
CREATE TRIGGER `trg_emprestimo_before_update`
BEFORE UPDATE ON `emprestimo`
FOR EACH ROW
BEGIN
  IF OLD.status IN ('FINALIZADO', 'CANCELADO') AND NEW.status <> OLD.status THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: Emprestimo ja encerrado (finalizado ou cancelado) nao pode ter o status alterado.';
  END IF;

  IF OLD.status = 'RETIRADO' AND NEW.status = 'CANCELADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF09: Um emprestimo ja retirado nao pode ser cancelado; realize a devolucao.';
  END IF;

  IF OLD.status = 'PENDENTE' AND NEW.status = 'FINALIZADO' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: Um emprestimo pendente precisa ter a retirada confirmada antes da devolucao.';
  END IF;

  IF NEW.status = 'RETIRADO'
     AND (NEW.retirada_confirmada <> 1 OR NEW.responsabilidade_confirmada <> 1) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: A retirada exige confirmacao de retirada e de responsabilidade do professor.';
  END IF;

  IF NEW.status = 'FINALIZADO' AND NEW.devolucao_real IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RF08: A finalizacao do emprestimo exige o registro da data e hora reais de devolucao.';
  END IF;
END$$

-- ----------------------------------------------------------------------------
-- Trigger 4: Proteção de retenção mínima de 1 ano do histórico (RF 12 e RNF 22)
-- ----------------------------------------------------------------------------
CREATE TRIGGER `trg_historico_before_delete`
BEFORE DELETE ON `historico_emprestimo`
FOR EACH ROW
BEGIN
  IF OLD.data_hora >= DATE_SUB(NOW(), INTERVAL 1 YEAR) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'RNF22: O historico de emprestimos nao pode ser apagado antes de 1 ano.';
  END IF;
END$$

DELIMITER ;
