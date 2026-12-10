-- ============================================================================
-- Sistema de Gerenciamento de Empréstimo de Equipamentos (UEMA)
-- Script 01: Criação do Esquema, Tabelas, Restrições e Índices (DDL)
-- Banco de Dados: MySQL 8.0+ (Engine InnoDB / Transacional ACID)
-- ============================================================================

SET NAMES utf8mb4;

DROP SCHEMA IF EXISTS `gerenciamento_equipamentos`;
CREATE SCHEMA `gerenciamento_equipamentos`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `gerenciamento_equipamentos`;

-- ----------------------------------------------------------------------------
-- 1. USUARIO (RF 01, RF 02, RNF 27, RNF 28)
-- Exclusão lógica via coluna `ativo` para preservar histórico (RF 01, RNF 22).
-- ----------------------------------------------------------------------------
CREATE TABLE `usuario` (
  `id_usuario` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `senha_hash` VARCHAR(255) NOT NULL,
  `perfil` ENUM('PROFESSOR', 'RESPONSAVEL_TI', 'ADMINISTRADOR') NOT NULL DEFAULT 'PROFESSOR',
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id_usuario`),
  UNIQUE INDEX `uq_usuario_email` (`email`),
  INDEX `idx_usuario_perfil_ativo` (`perfil`, `ativo`)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 2. SALA (RF 03)
-- Exclusão lógica via coluna `ativa`.
-- ----------------------------------------------------------------------------
CREATE TABLE `sala` (
  `id_sala` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(60) NOT NULL,
  `ativa` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id_sala`),
  UNIQUE INDEX `uq_sala_nome` (`nome`)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 3. DISCIPLINA (RF 04)
-- ----------------------------------------------------------------------------
CREATE TABLE `disciplina` (
  `id_disciplina` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `codigo` VARCHAR(20) NOT NULL,
  PRIMARY KEY (`id_disciplina`),
  UNIQUE INDEX `uq_disciplina_codigo` (`codigo`)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 4. TIPO_EQUIPAMENTO (RF 05)
-- Categorias de equipamentos (ex.: Datashow, Notebook).
-- ----------------------------------------------------------------------------
CREATE TABLE `tipo_equipamento` (
  `id_tipo` INT NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(60) NOT NULL,
  `descricao` VARCHAR(200) NULL DEFAULT NULL,
  PRIMARY KEY (`id_tipo`),
  UNIQUE INDEX `uq_tipo_equipamento_nome` (`nome`)
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 5. EQUIPAMENTO (RF 06, RF 07, RF 10)
-- Cada linha representa uma unidade física (ex.: número de patrimônio).
-- `ON DELETE RESTRICT` impede remover tipo com equipamentos cadastrados (RF 05).
-- Índice composto `(id_tipo, status)` acelera seleção com lock `FOR UPDATE`
-- (RNF 21) e relatórios de disponibilidade/manutenção (RF 13, RF 14, RNF 23).
-- ----------------------------------------------------------------------------
CREATE TABLE `equipamento` (
  `id_equipamento` INT NOT NULL AUTO_INCREMENT,
  `id_tipo` INT NOT NULL,
  `identificacao` VARCHAR(30) NOT NULL,
  `status` ENUM('DISPONIVEL', 'RESERVADO', 'EMPRESTADO', 'MANUTENCAO', 'INATIVO') NOT NULL DEFAULT 'DISPONIVEL',
  PRIMARY KEY (`id_equipamento`),
  UNIQUE INDEX `uq_equipamento_identificacao` (`identificacao`),
  INDEX `fk_equipamento_tipo` (`id_tipo`),
  INDEX `idx_equipamento_tipo_status` (`id_tipo`, `status`),
  INDEX `idx_equipamento_status` (`status`),
  CONSTRAINT `fk_equipamento_tipo`
    FOREIGN KEY (`id_tipo`)
    REFERENCES `tipo_equipamento` (`id_tipo`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE = InnoDB;

-- ----------------------------------------------------------------------------
-- 6. EMPRESTIMO (RF 08, RF 09, RF 15-18, RNF 20-25)
-- `ON DELETE RESTRICT` impede remover equipamento já emprestado (RF 06)
-- e preserva vínculos com usuário, disciplina e sala.
-- ----------------------------------------------------------------------------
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
  `retirada_confirmada` TINYINT(1) NOT NULL DEFAULT 0,
  `responsabilidade_confirmada` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('PENDENTE', 'RETIRADO', 'FINALIZADO', 'CANCELADO') NOT NULL DEFAULT 'PENDENTE',
  PRIMARY KEY (`id_emprestimo`),
  INDEX `fk_emprestimo_usuario` (`id_usuario`),
  INDEX `fk_emprestimo_equipamento` (`id_equipamento`),
  INDEX `fk_emprestimo_disciplina` (`id_disciplina`),
  INDEX `fk_emprestimo_sala` (`id_sala`),
  INDEX `idx_emprestimo_status_data` (`status`, `data_emprestimo`, `devolucao_prevista`),
  INDEX `idx_emprestimo_data` (`data_emprestimo`),
  INDEX `idx_emprestimo_usuario_data` (`id_usuario`, `data_emprestimo`),
  CONSTRAINT `chk_emprestimo_horarios`
    CHECK (`devolucao_prevista` > `hora_saida`),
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

-- ----------------------------------------------------------------------------
-- 7. HISTORICO_EMPRESTIMO (RF 12, RF 19, RNF 22)
-- Registra cada operação (REGISTRO, RETIRADA, DEVOLUCAO, CANCELAMENTO) com
-- data/hora e o usuário operador que a executou.
-- `ON DELETE RESTRICT` protege o histórico contra exclusão acidental.
-- ----------------------------------------------------------------------------
CREATE TABLE `historico_emprestimo` (
  `id_historico` INT NOT NULL AUTO_INCREMENT,
  `id_emprestimo` INT NOT NULL,
  `id_usuario` INT NOT NULL,
  `operacao` ENUM('REGISTRO', 'RETIRADA', 'DEVOLUCAO', 'CANCELAMENTO') NOT NULL,
  `data_hora` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_historico`),
  INDEX `fk_hist_emprestimo` (`id_emprestimo`),
  INDEX `fk_hist_emprestimo_usuario` (`id_usuario`),
  INDEX `idx_hist_emprestimo_data` (`id_emprestimo`, `data_hora`),
  CONSTRAINT `fk_hist_emprestimo`
    FOREIGN KEY (`id_emprestimo`)
    REFERENCES `emprestimo` (`id_emprestimo`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_emprestimo_usuario`
    FOREIGN KEY (`id_usuario`)
    REFERENCES `usuario` (`id_usuario`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE = InnoDB;
