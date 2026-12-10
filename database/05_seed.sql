-- ============================================================================
-- Sistema de Gerenciamento de Empréstimo de Equipamentos (UEMA)
-- Script 05: Carga Inicial de Dados (Seeds) para Testes e Demonstração
-- ============================================================================
-- Senha padrão de todos os usuários de demonstração: 123456 (BCrypt)
-- ============================================================================

SET NAMES utf8mb4;
USE `gerenciamento_equipamentos`;

-- Hash BCrypt (custo 10) para a senha '123456' (validado com Spring Security BCryptPasswordEncoder)
SET @senha_padrao = '$2a$10$eJCG0PgGn0a4/CbDDrOidORcoAge355nb/GCyCw2LueYstxMv6Vce';

-- ----------------------------------------------------------------------------
-- 1. USUÁRIOS (RF 01, RF 02, RNF 27, RNF 28)
-- Inclui Administrador, Responsável de TI, Professores ativos e 1 Professor
-- desativado (para demonstrar manutenção do histórico - RF 01 / RF 12 / RNF 22).
-- ----------------------------------------------------------------------------
INSERT INTO `usuario` (`id_usuario`, `nome`, `email`, `senha_hash`, `perfil`, `ativo`) VALUES
  (1, 'Admin Coordenação CECEN', 'admin@uema.br',          @senha_padrao, 'ADMINISTRADOR',  1),
  (2, 'Carlos Mendes (Suporte TI)', 'ti@uema.br',          @senha_padrao, 'RESPONSAVEL_TI', 1),
  (3, 'Prof.ª Ana Paula Ribeiro', 'ana.ribeiro@uema.br',   @senha_padrao, 'PROFESSOR',      1),
  (4, 'Prof. Marcos Vinícius Costa', 'marcos.costa@uema.br', @senha_padrao, 'PROFESSOR',    1),
  (5, 'Prof. Roberto Almeida', 'roberto.almeida@uema.br',  @senha_padrao, 'PROFESSOR',      0);

-- ----------------------------------------------------------------------------
-- 2. SALAS (RF 03)
-- ----------------------------------------------------------------------------
INSERT INTO `sala` (`id_sala`, `nome`, `ativa`) VALUES
  (1, 'Sala 101 - Prédio Engenharia', 1),
  (2, 'Sala 102 - Prédio Engenharia', 1),
  (3, 'Laboratório de Computação 01', 1),
  (4, 'Auditório CECEN',              1),
  (5, 'Sala 204 (Em Reforma)',        0);

-- ----------------------------------------------------------------------------
-- 3. DISCIPLINAS (RF 04)
-- ----------------------------------------------------------------------------
INSERT INTO `disciplina` (`id_disciplina`, `nome`, `codigo`) VALUES
  (1, 'Banco de Dados',                   'EC042'),
  (2, 'Engenharia de Software',           'EC051'),
  (3, 'Redes de Computadores',            'EC063'),
  (4, 'Algoritmos e Estruturas de Dados', 'EC021'),
  (5, 'Arquitetura de Computadores',      'EC034');

-- ----------------------------------------------------------------------------
-- 4. TIPOS DE EQUIPAMENTO (RF 05)
-- ----------------------------------------------------------------------------
INSERT INTO `tipo_equipamento` (`id_tipo`, `nome`, `descricao`) VALUES
  (1, 'Datashow',                  'Projetor multimídia HDMI/VGA com controle remoto e cabo de força'),
  (2, 'Notebook',                  'Notebook institucional Core i5, 16GB RAM para apoio às aulas'),
  (3, 'Caixa de Som Amplificada',  'Caixa acústica portátil com entrada P2/Bluetooth e microfone'),
  (4, 'Kit Adaptador HDMI/VGA',    'Adaptador conversor HDMI para VGA com cabo auxiliar de áudio');

-- ----------------------------------------------------------------------------
-- 5. EQUIPAMENTOS - UNIDADES FÍSICAS (RF 06, RF 07)
-- Observação: Os status RESERVADO e EMPRESTADO abaixo refletem exatamente
-- os empréstimos ativos inseridos na sequência.
-- A categoria 'Caixa de Som Amplificada' propositalmente inicia com 0 unidades
-- disponíveis (1 EMPRESTADO + 1 MANUTENCAO) para demonstrar o Alerta RF 11.
-- ----------------------------------------------------------------------------
INSERT INTO `equipamento` (`id_equipamento`, `id_tipo`, `identificacao`, `status`) VALUES
  (1,  1, 'PAT-DS-001', 'DISPONIVEL'),
  (2,  1, 'PAT-DS-002', 'DISPONIVEL'),
  (3,  1, 'PAT-DS-003', 'RESERVADO'),
  (4,  1, 'PAT-DS-004', 'MANUTENCAO'),
  (5,  2, 'PAT-NB-001', 'DISPONIVEL'),
  (6,  2, 'PAT-NB-002', 'EMPRESTADO'),
  (7,  2, 'PAT-NB-003', 'INATIVO'),
  (8,  3, 'PAT-CS-001', 'EMPRESTADO'),
  (9,  3, 'PAT-CS-002', 'MANUTENCAO'),
  (10, 4, 'PAT-AD-001', 'DISPONIVEL'),
  (11, 4, 'PAT-AD-002', 'DISPONIVEL');

-- ----------------------------------------------------------------------------
-- 6. EMPRÉSTIMOS E HISTÓRICO (RF 08, RF 09, RF 12, RF 15-19)
-- Cenários cobertos:
--   #1: Finalizado no prazo (do professor hoje desativado -> mostra retenção RNF 22)
--   #2: Finalizado COM ATRASO (devolvido após devolucao_prevista -> RF 18)
--   #3: Cancelado antes da retirada (RF 09)
--   #4: Ativo PENDENTE hoje -> equipamento PAT-DS-003 está RESERVADO (RF 15)
--   #5: Ativo RETIRADO ATRASADO (ontem, ainda não devolvido) -> PAT-CS-001 EMPRESTADO (RF 15 e RF 16)
--   #6: Ativo RETIRADO hoje (até 23:50) -> PAT-NB-002 EMPRESTADO (RF 15)
-- ----------------------------------------------------------------------------
INSERT INTO `emprestimo` (
  `id_emprestimo`, `id_usuario`, `id_equipamento`, `id_disciplina`, `id_sala`,
  `data_emprestimo`, `hora_saida`, `devolucao_prevista`, `devolucao_real`,
  `retirada_confirmada`, `responsabilidade_confirmada`, `status`
) VALUES
  -- #1 Finalizado no prazo (Prof. Roberto - atualmente desativado)
  (1, 5, 1, 4, 1,
   DATE_SUB(CURDATE(), INTERVAL 5 DAY), '08:00:00', '11:40:00',
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '11:32:00'),
   1, 1, 'FINALIZADO'),

  -- #2 Finalizado com atraso (Prof. Marcos devolveu 45 min após o previsto)
  (2, 4, 2, 3, 2,
   DATE_SUB(CURDATE(), INTERVAL 3 DAY), '14:00:00', '17:30:00',
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '18:15:00'),
   1, 1, 'FINALIZADO'),

  -- #3 Cancelado antes da retirada (Prof.ª Ana Paula)
  (3, 3, 5, 1, 3,
   DATE_SUB(CURDATE(), INTERVAL 2 DAY), '08:00:00', '11:40:00',
   NULL,
   0, 0, 'CANCELADO'),

  -- #4 Pendente hoje aguardando retirada (Prof.ª Ana Paula -> PAT-DS-003 RESERVADO)
  (4, 3, 3, 1, 1,
   CURDATE(), '13:30:00', '17:10:00',
   NULL,
   0, 0, 'PENDENTE'),

  -- #5 Retirado ontem e AINDA NÃO DEVOLVIDO -> ATRASADO! (Prof. Marcos -> PAT-CS-001 EMPRESTADO)
  (5, 4, 8, 2, 4,
   DATE_SUB(CURDATE(), INTERVAL 1 DAY), '18:30:00', '21:50:00',
   NULL,
   1, 1, 'RETIRADO'),

  -- #6 Retirado hoje em andamento no prazo (Prof.ª Ana Paula -> PAT-NB-002 EMPRESTADO)
  (6, 3, 6, 1, 3,
   CURDATE(), '07:30:00', '23:50:00',
   NULL,
   1, 1, 'RETIRADO');

INSERT INTO `historico_emprestimo` (`id_emprestimo`, `id_usuario`, `operacao`, `data_hora`) VALUES
  -- Empréstimo #1
  (1, 5, 'REGISTRO',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '07:45:00')),
  (1, 2, 'RETIRADA',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '07:58:00')),
  (1, 2, 'DEVOLUCAO',    TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '11:32:00')),
  -- Empréstimo #2
  (2, 4, 'REGISTRO',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '13:40:00')),
  (2, 2, 'RETIRADA',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '13:55:00')),
  (2, 2, 'DEVOLUCAO',    TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 3 DAY), '18:15:00')),
  -- Empréstimo #3
  (3, 3, 'REGISTRO',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '07:30:00')),
  (3, 3, 'CANCELAMENTO', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 2 DAY), '07:50:00')),
  -- Empréstimo #4
  (4, 3, 'REGISTRO',     TIMESTAMP(CURDATE(), '08:10:00')),
  -- Empréstimo #5
  (5, 4, 'REGISTRO',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '18:05:00')),
  (5, 2, 'RETIRADA',     TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 1 DAY), '18:25:00')),
  -- Empréstimo #6
  (6, 3, 'REGISTRO',     TIMESTAMP(CURDATE(), '07:15:00')),
  (6, 2, 'RETIRADA',     TIMESTAMP(CURDATE(), '07:28:00'));
