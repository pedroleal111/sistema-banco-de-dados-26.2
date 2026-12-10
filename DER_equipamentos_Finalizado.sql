-- Sistema de Gerenciamento de Empréstimo de Equipamentos
-- Generalização do módulo de datashows: qualquer equipamento pode ser emprestado
-- Base: DER_datashows_status.sql
--
-- Somente o modelo (tabelas e relacionamentos), sem triggers, procedures ou views.
--   * TIPO_EQUIPAMENTO guarda as categorias (datashow, notebook, ...)
--   * EQUIPAMENTO tem uma linha por unidade, com o status
--   * EMPRESTIMO aponta para a unidade emprestada; HISTORICO_EMPRESTIMO registra as operações

DROP SCHEMA IF EXISTS `gerenciamento_equipamentos`;
CREATE SCHEMA `gerenciamento_equipamentos` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `gerenciamento_equipamentos`;

CREATE TABLE `usuario` (
  `id_usuario` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `senha_hash` VARCHAR(255) NOT NULL,
  `perfil` ENUM('PROFESSOR', 'RESPONSAVEL_TI', 'ADMINISTRADOR') NOT NULL DEFAULT 'PROFESSOR',
  `ativo` TINYINT(1) NOT NULL DEFAULT TRUE,
  PRIMARY KEY (`id_usuario`),
  UNIQUE INDEX `uq_usuario_email` (`email`)
) ENGINE = InnoDB;

CREATE TABLE `sala` (
  `id_sala` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(60) NOT NULL,
  `ativa` TINYINT(1) NOT NULL DEFAULT TRUE,
  PRIMARY KEY (`id_sala`),
  UNIQUE INDEX `uq_sala_nome` (`nome`)
) ENGINE = InnoDB;

CREATE TABLE `disciplina` (
  `id_disciplina` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `codigo` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`id_disciplina`),
  UNIQUE INDEX `uq_disciplina_codigo` (`codigo`)
) ENGINE = InnoDB;

CREATE TABLE `tipo_equipamento` (
  `id_tipo` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(60) NOT NULL,
  `descricao` VARCHAR(200) NULL DEFAULT NULL,
  PRIMARY KEY (`id_tipo`),
  UNIQUE INDEX `uq_tipo_equipamento_nome` (`nome`)
) ENGINE = InnoDB;

-- Uma linha por unidade. O status acompanha o ciclo do empréstimo:
--   DISPONIVEL -> RESERVADO (empréstimo registrado)
--   RESERVADO  -> EMPRESTADO (retirada confirmada)
--   EMPRESTADO -> DISPONIVEL (devolução registrada)
--   RESERVADO  -> DISPONIVEL (empréstimo cancelado)
-- MANUTENCAO e INATIVO são definidos manualmente pelo administrador.
CREATE TABLE `equipamento` (
  `id_equipamento` INT NOT NULL AUTO_INCREMENT,
  `id_tipo` INT NOT NULL,
  `identificacao` VARCHAR(30) NOT NULL,
  `status` ENUM('DISPONIVEL', 'RESERVADO', 'EMPRESTADO', 'MANUTENCAO', 'INATIVO') NOT NULL DEFAULT 'DISPONIVEL',
  PRIMARY KEY (`id_equipamento`),
  UNIQUE INDEX `uq_equipamento_identificacao` (`identificacao`),
  INDEX `fk_equipamento_tipo` (`id_tipo`),
  CONSTRAINT `fk_equipamento_tipo`
    FOREIGN KEY (`id_tipo`)
    REFERENCES `tipo_equipamento` (`id_tipo`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE = InnoDB;

CREATE TABLE `emprestimo` (
  `id_emprestimo` INT NOT NULL AUTO_INCREMENT,
  `id_usuario` INT NOT NULL,
  `id_equipamento` INT NOT NULL,
  `id_disciplina` INT NOT NULL,
  `id_sala` INT NOT NULL,
  `data_emprestimo` DATE NOT NULL,
  `hora_saida` TIME NOT NULL,
  `devolucao_prevista` TIME NOT NULL,
  `devolucao_real` DATETIME NULL DEFAULT NULL,
  `retirada_confirmada` TINYINT(1) NOT NULL DEFAULT FALSE,
  `responsabilidade_confirmada` TINYINT(1) NOT NULL DEFAULT FALSE,
  `status` ENUM('PENDENTE', 'RETIRADO', 'FINALIZADO', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
  PRIMARY KEY (`id_emprestimo`),
  INDEX `fk_emprestimo_usuario` (`id_usuario`),
  INDEX `fk_emprestimo_equipamento` (`id_equipamento`),
  INDEX `fk_emprestimo_disciplina` (`id_disciplina`),
  INDEX `fk_emprestimo_sala` (`id_sala`),
  CONSTRAINT `fk_emprestimo_usuario`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `usuario` (`id_usuario`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_emprestimo_equipamento`
    FOREIGN KEY (`id_equipamento`)
    REFERENCES `equipamento` (`id_equipamento`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_emprestimo_disciplina`
    FOREIGN KEY (`id_disciplina`)
    REFERENCES `disciplina` (`id_disciplina`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_emprestimo_sala`
    FOREIGN KEY (`id_sala`)
    REFERENCES `sala` (`id_sala`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE = InnoDB;

CREATE TABLE `historico_emprestimo` (
  `id_historico` INT NOT NULL AUTO_INCREMENT,
  `id_emprestimo` INT NOT NULL,
  `id_usuario` INT NOT NULL,
  `operacao` VARCHAR(50) NOT NULL,
  `data_hora` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_historico`),
  INDEX `fk_hist_emprestimo` (`id_emprestimo`),
  INDEX `fk_hist_emprestimo_usuario` (`id_usuario`),
  CONSTRAINT `fk_hist_emprestimo`
    FOREIGN KEY (`id_emprestimo`)
    REFERENCES `emprestimo` (`id_emprestimo`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_emprestimo_usuario`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `usuario` (`id_usuario`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE = InnoDB;
