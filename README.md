# Sistema de Gerenciamento de Empréstimo de Equipamentos — UEMA

Projeto da disciplina de **Banco de Dados** — **Engenharia de Computação (UEMA)**  
**Integrantes:** Fabrício Junior, Guilherme Oliveira e Pedro Leal

Sistema completo com foco principal na engenharia de banco de dados relacional em **MySQL 8.0** (modelagem normalizada, integridade referencial, índices compostos, *Triggers*, *Stored Procedures* transacionais com bloqueio pessimista `FOR UPDATE` e *Views* analíticas), integrado a uma API **Java 21 + Spring Boot (`JdbcTemplate` + JWT/BCrypt)** e interface web **React + Vite**.

---

## 1. Arquitetura do Banco de Dados (`database/`)

Toda a regra crítica de consistência vive diretamente no **MySQL 8.0 (`ENGINE = InnoDB`)**:

| Arquivo | Responsabilidade | Requisitos Cobertos |
| :--- | :--- | :--- |
| `database/01_schema.sql` | Criação do schema `gerenciamento_equipamentos`, 7 tabelas (`usuario`, `sala`, `disciplina`, `tipo_equipamento`, `equipamento`, `emprestimo`, `historico_emprestimo`), chaves estrangeiras `ON DELETE RESTRICT`, `CHECK` de horários e índices compostos | RF 01–07, RNF 23–26 |
| `database/02_triggers.sql` | `trg_equipamento_before_update` (impede manutenção/inativação de item reservado ou emprestado e protege transições automáticas), `trg_equipamento_before_delete` (protege unidades já emprestadas), `trg_emprestimo_before_update` (máquina de estados do empréstimo) e `trg_historico_before_delete` (retenção mínima de 1 ano) | RF 06–10, RNF 22 |
| `database/03_procedures.sql` | `sp_registrar_emprestimo` (alocação automática da unidade com `SELECT ... FOR UPDATE`), `sp_confirmar_retirada`, `sp_registrar_devolucao`, `sp_cancelar_emprestimo`, `sp_relatorio_emprestimos_periodo` e `sp_relatorio_emprestimos_professor` | RF 08–12, RF 17–18, RNF 20–21 |
| `database/04_views_relatorios.sql` | `vw_disponibilidade_por_tipo`, `vw_equipamentos_manutencao`, `vw_detalhes_emprestimos`, `vw_emprestimos_ativos`, `vw_emprestimos_atrasados` e `vw_historico_operacoes` | RF 11, RF 13–17, RF 19 |
| `database/05_seed.sql` | Carga inicial de usuários (BCrypt), salas, disciplinas, tipos, equipamentos e empréstimos em todos os cenários (pendente, em aula, atrasado, finalizado no prazo, finalizado com atraso e cancelado) | Demonstração completa |
| `database/06_roteiro_demonstracao.sql` | Roteiro comentado de consultas e testes de bloqueio/concorrência para apresentação no MySQL Workbench | Avaliação de BD |

---

## 2. Como Executar o Projeto (Windows PowerShell)

### Pré-requisitos
- **MySQL Server 8.0+** rodando localmente na porta `3306` (ou Docker com `docker compose up -d`)
- **Java JDK 21**
- **Node.js 20+**

### Passo 1 — Configurar o arquivo `.env`
Copie `env.example` para `.env` na raiz do projeto (o `.env` já é ignorado pelo Git) e informe seu usuário e senha local do MySQL (`DB_USERNAME` e `DB_PASSWORD`).

### Passo 2 — Criar e popular o banco MySQL
```powershell
powershell -ExecutionPolicy Bypass -File scripts\init-db.ps1
```

### Passo 3 — Iniciar o Backend (porta `8080`)
O script localiza automaticamente o JDK 21 e baixa o Maven localmente em `.tools/` caso não esteja instalado no sistema:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\run-backend.ps1
```

### Passo 4 — Iniciar o Frontend (porta `5173`)
Em outro terminal:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\run-frontend.ps1
```
Acesse **http://localhost:5173** no navegador.

### Backup do Banco (RNF 20)
```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1
```
Gera um dump consistente (`--single-transaction --routines --triggers`) dentro da pasta `backups/`.

---

## 3. Contas de Demonstração (`05_seed.sql`)

Senha padrão para todas as contas iniciais: **`123456`** (armazenada com hash BCrypt):

| Perfil | E-mail | Permissões Principais |
| :--- | :--- | :--- |
| **Administrador** | `admin@uema.br` | Cadastros completos (usuários, salas, disciplinas, tipos e equipamentos/manutenção), relatórios B2 e operações de empréstimo |
| **Responsável de TI** | `ti@uema.br` | Acompanhamento de retiradas e devoluções, registro/cancelamento e todos os relatórios gerenciais B2 |
| **Professora (Ativa)** | `ana.ribeiro@uema.br` | Consulta de disponibilidade, solicitação de empréstimo por tipo, confirmação de retirada/devolução e histórico próprio |
| **Professor (Ativo)** | `marcos.costa@uema.br` | Conta com exemplo de empréstimo em atraso para demonstração do RF 16 e RF 18 |
| **Professor (Inativo)** | `roberto.almeida@uema.br` | Login bloqueado (RF 01), mantendo histórico preservado no banco (RF 12 e RNF 22) |

---

## 4. Guia de Colaboração no GitHub para o Grupo

A forma mais simples para vocês três é usar **um repositório compartilhado**: uma pessoa cria o repositório, convida os outros dois e cada um trabalha em uma branch. Depois, as mudanças entram na branch principal (`main`) por meio de *pull requests*. [Sobre o Git](https://docs.github.com/en/get-started/using-git/about-git) · [GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow)

### Fluxo resumido por tarefa
1. Atualizar a branch principal e criar uma branch nova:
```bash
git switch main
git pull origin main
git switch -c feat/minha-tarefa
```
2. Salvar e publicar as mudanças:
```bash
git status
git add .
git commit -m "Descreve a mudanca realizada"
git push -u origin feat/minha-tarefa
```
3. Abrir um **Pull Request** no GitHub para `main`, pedir revisão de um colega e fazer o merge.
4. **Cuidado importante:** nunca enviem senhas, tokens ou `.env` para o repositório.
