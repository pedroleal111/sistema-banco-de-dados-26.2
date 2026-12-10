# Sistema de Empréstimo de Equipamentos — UEMA

Aplicação web desenvolvida para organizar a reserva, retirada e devolução de equipamentos de apoio às aulas (como datashows, notebooks, caixas de som e adaptadores), substituindo o controle manual em papel.

Projeto da disciplina de **Banco de Dados** — **Engenharia de Computação (UEMA)**  
**Equipe:** Fabrício Junior, Guilherme Oliveira e Pedro Leal

---

## Como o sistema funciona

- **Professores** consultam quais categorias têm equipamentos livres e fazem a solicitação informando apenas o tipo de equipamento, a sala, a disciplina e o horário da aula. O banco separa automaticamente uma unidade disponível.
- **Equipe de TI** acompanha as reservas do dia, confirma a retirada junto ao professor, registra as devoluções e consulta empréstimos em andamento ou em atraso.
- **Administradores** gerenciam os cadastros de salas, disciplinas, categorias, unidades do patrimônio (incluindo envio para manutenção ou inativação) e contas de usuários.

Todas as movimentações ficam registradas no histórico de cada empréstimo.

---

## Estrutura do projeto

- `database/` — Scripts SQL do MySQL 8.0 (tabelas, triggers de validação, procedures de empréstimo e relatórios, views e dados iniciais de exemplo).
- `backend/` — API REST em Java 21 com Spring Boot e `JdbcTemplate`.
- `frontend/` — Interface web em React + Vite.
- `scripts/` — Scripts PowerShell para criar o banco, fazer backup e iniciar a aplicação no Windows.

---

## Como rodar no seu computador

### Pré-requisitos
- **MySQL Server 8.0+** rodando na porta `3306` (ou Docker com `docker compose up -d`)
- **Java JDK 21**
- **Node.js 20+**

### 1. Configurar a conexão com o banco
Copie o arquivo `env.example` para um novo arquivo chamado `.env` na raiz do projeto e coloque o seu usuário e senha do MySQL local:

```env
DB_USERNAME=root
DB_PASSWORD=sua_senha_do_mysql
```

### 2. Criar e popular o banco de dados
No PowerShell, na pasta raiz do projeto:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\init-db.ps1
```

### 3. Iniciar o backend e o frontend
Abra **dois terminais** na pasta do projeto:

**Terminal 1 (API na porta 8080):**
```powershell
powershell -ExecutionPolicy Bypass -File scripts\run-backend.ps1
```

**Terminal 2 (Interface web na porta 5173):**
```powershell
powershell -ExecutionPolicy Bypass -File scripts\run-frontend.ps1
```

Depois é só abrir **http://localhost:5173** no navegador.

---

## Contas prontas para teste

Ao rodar o script inicial do banco, estas contas já vêm cadastradas com a senha **`123456`**:

| Perfil | E-mail | O que pode fazer |
| :--- | :--- | :--- |
| **Administrador** | `admin@uema.br` | Acesso completo a cadastros, relatórios e empréstimos |
| **Suporte de TI** | `ti@uema.br` | Retiradas, devoluções, reservas e relatórios de acompanhamento |
| **Professora** | `ana.ribeiro@uema.br` | Solicitar equipamentos, consultar disponibilidade e ver seus empréstimos |
| **Professor** | `marcos.costa@uema.br` | Conta com exemplo de empréstimo em atraso para teste dos relatórios |

Para gerar uma cópia de segurança do banco a qualquer momento, execute:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup-db.ps1
```

---

