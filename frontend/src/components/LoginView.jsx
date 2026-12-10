import React, { useState } from 'react';
import { apiFetch, saveSession } from '../api.js';

export default function LoginView({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setErro('');
    setCarregando(true);
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, senha })
      });
      saveSession(data.token, data.usuario);
      onLoginSuccess(data.usuario);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  function preencherDemo(demoEmail) {
    setEmail(demoEmail);
    setSenha('123456');
    setErro('');
  }

  return (
    <main className="login-shell">
      <div className="login-card">
        <h1>Empréstimo de Equipamentos</h1>
        <p className="login-subtitle">
          Universidade Estadual do Maranhão (UEMA) — Controle Acadêmico e Suporte de TI
        </p>

        {erro && (
          <div className="banner banner-error" role="alert">
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} method="post" action="/api/auth/login">
          <div className="field" style={{ marginBlockEnd: '1rem' }}>
            <label htmlFor="login-email">E-mail institucional *</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (erro) setErro('');
              }}
              enterKeyHint="next"
            />
          </div>

          <div className="field" style={{ marginBlockEnd: '1.25rem' }}>
            <label htmlFor="login-password">Senha *</label>
            <div className="password-wrapper">
              <input
                id="login-password"
                name="password"
                type={mostrarSenha ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={senha}
                onChange={(e) => {
                  setSenha(e.target.value);
                  if (erro) setErro('');
                }}
                enterKeyHint="done"
              />
              <button
                type="button"
                className="btn btn-secondary"
                aria-pressed={mostrarSenha}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setMostrarSenha((v) => !v)}
              >
                {mostrarSenha ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ inlineSize: '100%' }}
            disabled={carregando}
          >
            {carregando ? 'Autenticando...' : 'Entrar no Sistema'}
          </button>
        </form>

        <div className="demo-box">
          <p style={{ margin: '0 0 0.5rem', fontWeight: 600 }}>
            Acesso rápido (contas de demonstração — senha <code>123456</code>):
          </p>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => preencherDemo('admin@uema.br')}
            >
              Administrador
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => preencherDemo('ti@uema.br')}
            >
              Responsável TI
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => preencherDemo('ana.ribeiro@uema.br')}
            >
              Professora Ana
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
