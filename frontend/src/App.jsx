import React, { useEffect, useState } from 'react';
import { clearSession, getSavedSession } from './api.js';
import LoginView from './components/LoginView.jsx';
import DisponibilidadePanel from './components/DisponibilidadePanel.jsx';
import EmprestimosPanel from './components/EmprestimosPanel.jsx';
import RelatoriosPanel from './components/RelatoriosPanel.jsx';
import CadastrosPanel from './components/CadastrosPanel.jsx';

export default function App() {
  const [usuario, setUsuario] = useState(() => getSavedSession()?.usuario || null);
  const [aba, setAba] = useState('emprestimos');
  const [tipoPreSelecionado, setTipoPreSelecionado] = useState(null);

  useEffect(() => {
    function handleExpired() {
      setUsuario(null);
    }
    window.addEventListener('uema-session-expired', handleExpired);
    return () => window.removeEventListener('uema-session-expired', handleExpired);
  }, []);

  if (!usuario) {
    return (
      <LoginView
        onLoginSuccess={(usr) => {
          setUsuario(usr);
          setAba('emprestimos');
        }}
      />
    );
  }

  const podeVerRelatoriosGerenciais =
    usuario.perfil === 'ADMINISTRADOR' || usuario.perfil === 'RESPONSAVEL_TI';
  const ehAdmin = usuario.perfil === 'ADMINISTRADOR';

  function handleLogout() {
    clearSession();
    setUsuario(null);
  }

  function handleSolicitarTipo(idTipo) {
    setTipoPreSelecionado(idTipo);
    setAba('emprestimos');
  }

  return (
    <div>
      <header className="topbar">
        <div className="topbar-brand">
          <h1>Sistema de Empréstimo de Equipamentos — UEMA</h1>
          <p>Engenharia de Computação · Banco de Dados MySQL 8.0</p>
        </div>
        <div className="topbar-user">
          <span>
            <strong>{usuario.nome}</strong>{' '}
            <span className="badge badge-info">{usuario.perfil}</span>
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Sair
          </button>
        </div>
      </header>

      <nav className="main-nav" aria-label="Navegação principal">
        <button
          type="button"
          className="nav-btn"
          aria-current={aba === 'emprestimos' ? 'page' : undefined}
          onClick={() => setAba('emprestimos')}
        >
          Empréstimos (Etapas 1–3)
        </button>
        <button
          type="button"
          className="nav-btn"
          aria-current={aba === 'disponibilidade' ? 'page' : undefined}
          onClick={() => setAba('disponibilidade')}
        >
          Disponibilidade (RF 11 e 13)
        </button>
        {podeVerRelatoriosGerenciais && (
          <button
            type="button"
            className="nav-btn"
            aria-current={aba === 'relatorios' ? 'page' : undefined}
            onClick={() => setAba('relatorios')}
          >
            Relatórios (B2)
          </button>
        )}
        {ehAdmin && (
          <button
            type="button"
            className="nav-btn"
            aria-current={aba === 'cadastros' ? 'page' : undefined}
            onClick={() => setAba('cadastros')}
          >
            Cadastros (Admin)
          </button>
        )}
      </nav>

      <main className="container">
        {aba === 'emprestimos' && (
          <EmprestimosPanel
            usuario={usuario}
            tipoPreSelecionado={tipoPreSelecionado}
            onLimparPreSelecao={() => setTipoPreSelecionado(null)}
          />
        )}
        {aba === 'disponibilidade' && (
          <DisponibilidadePanel onSolicitarTipo={handleSolicitarTipo} />
        )}
        {aba === 'relatorios' && podeVerRelatoriosGerenciais && <RelatoriosPanel />}
        {aba === 'cadastros' && ehAdmin && <CadastrosPanel usuarioLogado={usuario} />}
      </main>
    </div>
  );
}
