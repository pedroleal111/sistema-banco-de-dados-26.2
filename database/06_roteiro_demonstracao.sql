SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

-- Consultas e relatórios principais
SELECT * FROM `vw_disponibilidade_por_tipo`;
SELECT * FROM `vw_equipamentos_manutencao`;
SELECT * FROM `vw_emprestimos_ativos`;
SELECT * FROM `vw_emprestimos_atrasados`;

CALL `sp_relatorio_emprestimos_periodo`(DATE_SUB(CURDATE(), INTERVAL 30 DAY), CURDATE());
CALL `sp_relatorio_emprestimos_professor`(DATE_SUB(CURDATE(), INTERVAL 30 DAY), CURDATE());

SELECT * FROM `vw_historico_operacoes` WHERE `id_emprestimo` = 1 ORDER BY `data_hora` ASC;

-- Exemplo de ciclo completo de empréstimo (registro, retirada e devolução)
CALL `sp_registrar_emprestimo`(3, 1, 1, 2, CURDATE(), '18:30:00', '21:50:00', 3, @novo_emp, @equip_alocado);
SELECT @novo_emp AS emprestimo_criado, @equip_alocado AS unidade_reservada;

CALL `sp_confirmar_retirada`(@novo_emp, 1, 2);
CALL `sp_registrar_devolucao`(@novo_emp, 2);

SELECT * FROM `vw_historico_operacoes` WHERE `id_emprestimo` = @novo_emp ORDER BY `id_historico`;

-- Exemplos de validações do banco (descomente um por vez no Workbench para testar os bloqueios)
-- DELETE FROM `tipo_equipamento` WHERE `id_tipo` = 1;
-- DELETE FROM `equipamento` WHERE `id_equipamento` = 1;
-- UPDATE `equipamento` SET `status` = 'MANUTENCAO' WHERE `id_equipamento` = 6;
-- CALL `sp_cancelar_emprestimo`(6, 2);
-- CALL `sp_registrar_emprestimo`(3, 3, 1, 1, CURDATE(), '14:00:00', '16:00:00', 3, @e, @eq);
-- DELETE FROM `historico_emprestimo` WHERE `id_historico` = 1;
