-- ============================================================================
-- Sistema de Gerenciamento de Empréstimo de Equipamentos (UEMA)
-- Script 06: Roteiro de Consultas, Relatórios e Testes para Apresentação
-- ============================================================================
-- Este arquivo reúne os comandos SQL prontos para demonstrar o funcionamento
-- do banco de dados no MySQL Workbench / CLI durante a avaliação da disciplina.
-- ============================================================================

SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

-- ============================================================================
-- PARTE 1 — RELATÓRIOS E CONSULTAS (SEÇÃO B2 DOS REQUISITOS: RF 13 a RF 19)
-- ============================================================================

-- RF 13 + RF 11: Consulta de disponibilidade por tipo + Alerta de indisponibilidade
SELECT * FROM `vw_disponibilidade_por_tipo`;

-- RF 14: Consulta de equipamentos em manutenção
SELECT * FROM `vw_equipamentos_manutencao`;

-- RF 15: Relatório de empréstimos ativos (pendentes ou retirados)
SELECT * FROM `vw_emprestimos_ativos`;

-- RF 16: Relatório de empréstimos atrasados (retirados cuja devolução prevista já passou)
SELECT * FROM `vw_emprestimos_atrasados`;

-- RF 17: Relatório de empréstimos por período (últimos 30 dias)
CALL `sp_relatorio_emprestimos_periodo`(DATE_SUB(CURDATE(), INTERVAL 30 DAY), CURDATE());

-- RF 18: Relatório de empréstimos por professor no período (com contagem de atrasos)
CALL `sp_relatorio_emprestimos_professor`(DATE_SUB(CURDATE(), INTERVAL 30 DAY), CURDATE());

-- RF 19: Consulta do histórico de operações de um empréstimo específico (ex.: #1 e #2)
SELECT * FROM `vw_historico_operacoes` WHERE `id_emprestimo` = 1 ORDER BY `data_hora` ASC;
SELECT * FROM `vw_historico_operacoes` WHERE `id_emprestimo` = 2 ORDER BY `data_hora` ASC;

-- ============================================================================
-- PARTE 2 — CICLO COMPLETO DO EMPRÉSTIMO VIA STORED PROCEDURES (RF 08 a RF 12)
-- ============================================================================

-- Etapa 1 (Registro): Professora Ana (id=3) solicita um Datashow (id_tipo=1)
CALL `sp_registrar_emprestimo`(3, 1, 1, 2, CURDATE(), '18:30:00', '21:50:00', 3, @novo_emp, @equip_alocado);
SELECT @novo_emp AS emprestimo_criado, @equip_alocado AS unidade_reservada;

-- Verifica que o equipamento escolhido mudou automaticamente para RESERVADO:
SELECT * FROM `equipamento` WHERE `id_equipamento` = @equip_alocado;

-- Etapa 2 (Retirada): Responsável de TI (id=2) confirma retirada + responsabilidade (=1)
CALL `sp_confirmar_retirada`(@novo_emp, 1, 2);
SELECT * FROM `equipamento` WHERE `id_equipamento` = @equip_alocado; -- Agora EMPRESTADO

-- Etapa 3 (Devolução): Responsável de TI (id=2) registra devolução
CALL `sp_registrar_devolucao`(@novo_emp, 2);
SELECT * FROM `equipamento` WHERE `id_equipamento` = @equip_alocado; -- Volta a DISPONIVEL

-- Verifica as 3 operações gravadas automaticamente no histórico (RF 12):
SELECT * FROM `vw_historico_operacoes` WHERE `id_emprestimo` = @novo_emp ORDER BY `id_historico`;

-- ============================================================================
-- PARTE 3 — TESTES DAS REGRAS DE INTEGRIDADE E TRIGGERS (DEVEM GERAR ERRO!)
-- (Execute cada bloco individualmente no Workbench para demonstrar os bloqueios)
-- ============================================================================

-- [Teste RF 05] Tentar remover tipo de equipamento que possui unidades cadastradas:
-- DELETE FROM `tipo_equipamento` WHERE `id_tipo` = 1;

-- [Teste RF 06] Tentar remover equipamento que já foi emprestado:
-- DELETE FROM `equipamento` WHERE `id_equipamento` = 1;

-- [Teste RF 07] Tentar enviar para manutenção um equipamento RESERVADO (id=3) ou EMPRESTADO (id=6):
-- UPDATE `equipamento` SET `status` = 'MANUTENCAO' WHERE `id_equipamento` = 6;

-- [Teste RF 09] Tentar cancelar um empréstimo que JÁ FOI RETIRADO (ex.: id=6):
-- CALL `sp_cancelar_emprestimo`(6, 2);

-- [Teste RF 11] Tentar solicitar tipo sem unidades disponíveis (Caixa de Som id_tipo=3):
-- CALL `sp_registrar_emprestimo`(3, 3, 1, 1, CURDATE(), '14:00:00', '16:00:00', 3, @e, @eq);

-- [Teste RNF 22] Tentar apagar registro de histórico com menos de 1 ano:
-- DELETE FROM `historico_emprestimo` WHERE `id_historico` = 1;

-- ============================================================================
-- PARTE 4 — DEMONSTRAÇÃO DE CONCORRÊNCIA SIMULTÂNEA (RNF 21 - `FOR UPDATE`)
-- ============================================================================
-- Abra DUAS abas/sessões no MySQL Workbench para simular dois professores
-- disputando a última unidade disponível de um tipo ao mesmo tempo:
--
-- Na Sessão A:
--   START TRANSACTION;
--   SELECT id_equipamento FROM equipamento
--    WHERE id_tipo = 2 AND status = 'DISPONIVEL'
--    ORDER BY id_equipamento LIMIT 1 FOR UPDATE;
--   -- (Mantenha aberta sem COMMIT por alguns segundos: a linha id_equipamento=5 fica travada!)
--
-- Na Sessão B (ao mesmo tempo):
--   CALL sp_registrar_emprestimo(4, 2, 3, 1, CURDATE(), '19:00:00', '21:00:00', 4, @eB, @eqB);
--   -- A Sessão B aguarda a Sessão A finalizar. Se a Sessão A reservar a última
--   -- unidade e der COMMIT, a Sessão B imediatamente recebe o erro RF11 de
--   -- indisponibilidade, impedindo empréstimo duplicado da mesma unidade!
