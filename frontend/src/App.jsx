import React, { useEffect, useState } from 'react';
import { clearSession, getSavedSession } from './api.js';
import LoginView from './components/LoginView.jsx';
import DisponibilidadePanel from './components/DisponibilidadePanel.jsx';
import EmprestimosPanel from './components/EmprestimosPanel.jsx';
import RelatoriosPanel from './components/RelatoriosPanel.jsx';
import CadastrosPanel from './components/CadastrosPanel.jsx';

export function formatarPerfil(perfil) {
  if (perfil === 'ADMINISTRADOR') return 'Administrador';
  if (perfil === 'RESPONSAVEL_TI') return 'Responsável de TI';
  if (perfil === 'PROFESSOR') return 'Professor';
  return perfil;
}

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

  const podeVerRelatorios =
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
          <h1>Empréstimo de Equipamentos</h1>
          <p>Universidade Estadual do Maranhão — Controle de Apoio às Aulas</p>
        </div>
        <div className="topbar-user">
          <span>
            <strong>{usuario.nome}</strong>{' '}
            <span className="badge badge-info">{formatarPerfil(usuario.perfil)}</span>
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
          Empréstimos
        </button>
        <button
          type="button"
          className="nav-btn"
          aria-current={aba === 'disponibilidade' ? 'page' : undefined}
          onClick={() => setAba('disponibilidade')}
        >
          Disponibilidade
        </button>
        {podeVerRelatorios && (
          <button
            type="button"
            className="nav-btn"
            aria-current={aba === 'relatorios' ? 'page' : undefined}
            onClick={() => setAba('relatorios')}
          >
            Relatórios
          </button>
        )}
        {ehAdmin && (
          <button
            type="button"
            className="nav-btn"
            aria-current={aba === 'cadastros' ? 'page' : undefined}
            onClick={() => setAba('cadastros')}
          >
            Cadastros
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
        {aba === 'relatorios' && podeVerRelatorios && <RelatoriosPanel />}
        {aba === 'cadastros' && ehAdmin && <CadastrosPanel usuarioLogado={usuario} />}
      </main>
    </div>
  );
}
