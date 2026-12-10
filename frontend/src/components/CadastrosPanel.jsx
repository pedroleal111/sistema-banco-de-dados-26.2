import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

function renderBadgeEquipamento(status) {
  switch (status) {
    case 'DISPONIVEL':
      return <span className="badge badge-ok">✓ Disponível</span>;
    case 'RESERVADO':
      return <span className="badge badge-warn">◷ Reservado</span>;
    case 'EMPRESTADO':
      return <span className="badge badge-info">● Emprestado</span>;
    case 'MANUTENCAO':
      return <span className="badge badge-warn">⚙ Em Manutenção</span>;
    case 'INATIVO':
      return <span className="badge badge-neutral">✕ Inativo</span>;
    default:
      return <span className="badge badge-neutral">{status}</span>;
  }
}

export default function CadastrosPanel({ usuarioLogado }) {
  const [secao, setSecao] = useState('equipamentos');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  // Listas
  const [usuarios, setUsuarios] = useState([]);
  const [salas, setSalas] = useState([]);
  const [disciplinas, setDisciplinas] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [equipamentos, setEquipamentos] = useState([]);

  // Formulário Equipamento (RF 06, RF 07)
  const [eqEditId, setEqEditId] = useState(null);
  const [eqTipoId, setEqTipoId] = useState('');
  const [eqIdent, setEqIdent] = useState('');
  const [eqStatus, setEqStatus] = useState('DISPONIVEL');

  // Formulário Tipo (RF 05)
  const [tipoEditId, setTipoEditId] = useState(null);
  const [tipoNome, setTipoNome] = useState('');
  const [tipoDesc, setTipoDesc] = useState('');

  // Formulário Sala (RF 03)
  const [salaEditId, setSalaEditId] = useState(null);
  const [salaNome, setSalaNome] = useState('');
  const [salaAtiva, setSalaAtiva] = useState(true);

  // Formulário Disciplina (RF 04)
  const [discEditId, setDiscEditId] = useState(null);
  const [discCodigo, setDiscCodigo] = useState('');
  const [discNome, setDiscNome] = useState('');

  // Formulário Usuário (RF 01)
  const [usrEditId, setUsrEditId] = useState(null);
  const [usrNome, setUsrNome] = useState('');
  const [usrEmail, setUsrEmail] = useState('');
  const [usrSenha, setUsrSenha] = useState('');
  const [usrPerfil, setUsrPerfil] = useState('PROFESSOR');
  const [usrAtivo, setUsrAtivo] = useState(true);

  async function carregarDados() {
    try {
      const [u, s, d, t, eq] = await Promise.all([
        apiFetch('/api/usuarios'),
        apiFetch('/api/salas'),
        apiFetch('/api/disciplinas'),
        apiFetch('/api/tipos-equipamento'),
        apiFetch('/api/equipamentos')
      ]);
      setUsuarios(u);
      setSalas(s);
      setDisciplinas(d);
      setTipos(t);
      setEquipamentos(eq);
      if (!eqTipoId && t.length > 0) {
        setEqTipoId(String(t[0].idTipo));
      }
    } catch (err) {
      setErro(err.message);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function limparAvisos() {
    setErro('');
    setMensagem('');
  }

  // --- Ações Equipamento ---
  async function salvarEquipamento(e) {
    e.preventDefault();
    limparAvisos();
    try {
      const payload = { idTipo: Number(eqTipoId), identificacao: eqIdent, status: eqStatus };
      if (eqEditId) {
        await apiFetch(`/api/equipamentos/${eqEditId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setMensagem('Equipamento atualizado com sucesso.');
      } else {
        await apiFetch('/api/equipamentos', { method: 'POST', body: JSON.stringify(payload) });
        setMensagem('Unidade física cadastrada com sucesso.');
      }
      setEqEditId(null);
      setEqIdent('');
      setEqStatus('DISPONIVEL');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function alterarStatusRapidoEquipamento(eq, novoStatus) {
    limparAvisos();
    try {
      await apiFetch(`/api/equipamentos/${eq.idEquipamento}`, {
        method: 'PUT',
        body: JSON.stringify({
          idTipo: eq.idTipo,
          identificacao: eq.identificacao,
          status: novoStatus
        })
      });
      setMensagem(`Unidade ${eq.identificacao} alterada para ${novoStatus}.`);
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function excluirEquipamento(id) {
    limparAvisos();
    try {
      await apiFetch(`/api/equipamentos/${id}`, { method: 'DELETE' });
      setMensagem('Equipamento removido.');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  // --- Ações Tipo ---
  async function salvarTipo(e) {
    e.preventDefault();
    limparAvisos();
    try {
      const body = JSON.stringify({ nome: tipoNome, descricao: tipoDesc });
      if (tipoEditId) {
        await apiFetch(`/api/tipos-equipamento/${tipoEditId}`, { method: 'PUT', body });
        setMensagem('Tipo de equipamento atualizado.');
      } else {
        await apiFetch('/api/tipos-equipamento', { method: 'POST', body });
        setMensagem('Tipo de equipamento cadastrado.');
      }
      setTipoEditId(null);
      setTipoNome('');
      setTipoDesc('');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function excluirTipo(id) {
    limparAvisos();
    try {
      await apiFetch(`/api/tipos-equipamento/${id}`, { method: 'DELETE' });
      setMensagem('Tipo de equipamento removido.');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  // --- Ações Sala ---
  async function salvarSala(e) {
    e.preventDefault();
    limparAvisos();
    try {
      const body = JSON.stringify({ nome: salaNome, ativa: salaAtiva });
      if (salaEditId) {
        await apiFetch(`/api/salas/${salaEditId}`, { method: 'PUT', body });
        setMensagem('Sala atualizada.');
      } else {
        await apiFetch('/api/salas', { method: 'POST', body });
        setMensagem('Sala cadastrada.');
      }
      setSalaEditId(null);
      setSalaNome('');
      setSalaAtiva(true);
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function alternarSala(sala) {
    limparAvisos();
    try {
      await apiFetch(`/api/salas/${sala.idSala}/ativa`, {
        method: 'PATCH',
        body: JSON.stringify({ ativa: !sala.ativa })
      });
      setMensagem(`Sala "${sala.nome}" ${!sala.ativa ? 'ativada' : 'desativada'}.`);
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  // --- Ações Disciplina ---
  async function salvarDisciplina(e) {
    e.preventDefault();
    limparAvisos();
    try {
      const body = JSON.stringify({ nome: discNome, codigo: discCodigo });
      if (discEditId) {
        await apiFetch(`/api/disciplinas/${discEditId}`, { method: 'PUT', body });
        setMensagem('Disciplina atualizada.');
      } else {
        await apiFetch('/api/disciplinas', { method: 'POST', body });
        setMensagem('Disciplina cadastrada.');
      }
      setDiscEditId(null);
      setDiscCodigo('');
      setDiscNome('');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function excluirDisciplina(id) {
    limparAvisos();
    try {
      await apiFetch(`/api/disciplinas/${id}`, { method: 'DELETE' });
      setMensagem('Disciplina removida.');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  // --- Ações Usuário ---
  async function salvarUsuario(e) {
    e.preventDefault();
    limparAvisos();
    try {
      if (usrEditId) {
        await apiFetch(`/api/usuarios/${usrEditId}`, {
          method: 'PUT',
          body: JSON.stringify({
            nome: usrNome,
            email: usrEmail,
            senha: usrSenha || null,
            perfil: usrPerfil,
            ativo: usrAtivo
          })
        });
        setMensagem('Usuário atualizado.');
      } else {
        await apiFetch('/api/usuarios', {
          method: 'POST',
          body: JSON.stringify({
            nome: usrNome,
            email: usrEmail,
            senha: usrSenha,
            perfil: usrPerfil
          })
        });
        setMensagem('Usuário cadastrado com senha criptografada (BCrypt).');
      }
      setUsrEditId(null);
      setUsrNome('');
      setUsrEmail('');
      setUsrSenha('');
      setUsrPerfil('PROFESSOR');
      setUsrAtivo(true);
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function alternarUsuario(u) {
    limparAvisos();
    try {
      await apiFetch(`/api/usuarios/${u.idUsuario}/ativo`, {
        method: 'PATCH',
        body: JSON.stringify({ ativo: !u.ativo })
      });
      setMensagem(`Usuário "${u.nome}" ${!u.ativo ? 'reativado' : 'desativado (histórico preservado)'}.`);
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  const abas = [
    { id: 'equipamentos', rotulo: 'Unidades / Equipamentos (RF 06 e 07)' },
    { id: 'tipos', rotulo: 'Tipos de Equipamento (RF 05)' },
    { id: 'salas', rotulo: 'Salas (RF 03)' },
    { id: 'disciplinas', rotulo: 'Disciplinas (RF 04)' },
    { id: 'usuarios', rotulo: 'Usuários (RF 01)' }
  ];

  return (
    <section className="card" aria-labelledby="cad-heading">
      <div className="card-header">
        <h2 id="cad-heading">Cadastros Administrativos (Acesso Exclusivo Administrador — RNF 28)</h2>
      </div>

      <nav className="subnav" aria-label="Categorias de cadastro">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`btn btn-sm ${secao === a.id ? 'btn-primary' : 'btn-secondary'}`}
            aria-current={secao === a.id ? 'true' : undefined}
            onClick={() => {
              limparAvisos();
              setSecao(a.id);
            }}
          >
            {a.rotulo}
          </button>
        ))}
      </nav>

      {erro && (
        <div className="banner banner-error" role="alert">
          <span>{erro}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setErro('')}>Fechar</button>
        </div>
      )}
      {mensagem && (
        <div className="banner banner-ok" role="status" aria-live="polite">
          <span>{mensagem}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMensagem('')}>OK</button>
        </div>
      )}

      {/* 1. EQUIPAMENTOS */}
      {secao === 'equipamentos' && (
        <div>
          <form onSubmit={salvarEquipamento} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-eq-tipo">Tipo de equipamento *</label>
                <select
                  id="cad-eq-tipo"
                  name="idTipo"
                  required
                  value={eqTipoId}
                  onChange={(e) => setEqTipoId(e.target.value)}
                >
                  {tipos.map((t) => (
                    <option key={t.idTipo} value={t.idTipo}>{t.nome}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="cad-eq-ident">Identificação / Patrimônio *</label>
                <input
                  id="cad-eq-ident"
                  name="identificacao"
                  type="text"
                  required
                  maxLength={30}
                  spellCheck={false}
                  value={eqIdent}
                  onChange={(e) => setEqIdent(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cad-eq-status">Status administrativo *</label>
                <select
                  id="cad-eq-status"
                  name="status"
                  value={eqStatus}
                  onChange={(e) => setEqStatus(e.target.value)}
                >
                  <option value="DISPONIVEL">Disponível</option>
                  <option value="MANUTENCAO">Em manutenção</option>
                  <option value="INATIVO">Inativo</option>
                </select>
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary">
                  {eqEditId ? 'Salvar Alterações' : 'Cadastrar Unidade'}
                </button>
                {eqEditId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setEqEditId(null);
                      setEqIdent('');
                      setEqStatus('DISPONIVEL');
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </form>

          <div tabIndex={0} role="region" aria-labelledby="cap-cad-eq" className="table-wrapper">
            <table className="data-table">
              <caption id="cap-cad-eq">Unidades físicas cadastradas (Trigger trg_equipamento_before_update protege RF 07)</caption>
              <thead>
                <tr>
                  <th>Patrimônio</th>
                  <th>Tipo</th>
                  <th>Status Atual</th>
                  <th>Histórico</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {equipamentos.map((eq) => {
                  const bloqueadoPorEmprestimo = eq.status === 'RESERVADO' || eq.status === 'EMPRESTADO';
                  return (
                    <tr key={eq.idEquipamento}>
                      <th>{eq.identificacao}</th>
                      <td data-label="Tipo">{eq.tipoNome}</td>
                      <td data-label="Status">{renderBadgeEquipamento(eq.status)}</td>
                      <td data-label="Histórico">{eq.possuiHistoricoEmprestimo ? 'Já emprestado' : 'Sem empréstimos'}</td>
                      <td data-label="Ações">
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={bloqueadoPorEmprestimo}
                            onClick={() => {
                              setEqEditId(eq.idEquipamento);
                              setEqTipoId(String(eq.idTipo));
                              setEqIdent(eq.identificacao);
                              setEqStatus(bloqueadoPorEmprestimo ? 'DISPONIVEL' : eq.status);
                            }}
                          >
                            Editar
                          </button>
                          {eq.status !== 'MANUTENCAO' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => alterarStatusRapidoEquipamento(eq, 'MANUTENCAO')}
                            >
                              Manutenção
                            </button>
                          )}
                          {eq.status !== 'DISPONIVEL' && !bloqueadoPorEmprestimo && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              onClick={() => alterarStatusRapidoEquipamento(eq, 'DISPONIVEL')}
                            >
                              Disponibilizar
                            </button>
                          )}
                          {eq.status !== 'INATIVO' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => alterarStatusRapidoEquipamento(eq, 'INATIVO')}
                            >
                              Inativar
                            </button>
                          )}
                          {!eq.possuiHistoricoEmprestimo && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => excluirEquipamento(eq.idEquipamento)}
                            >
                              Remover
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. TIPOS DE EQUIPAMENTO */}
      {secao === 'tipos' && (
        <div>
          <form onSubmit={salvarTipo} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-tipo-nome">Nome do tipo *</label>
                <input
                  id="cad-tipo-nome"
                  name="nome"
                  type="text"
                  required
                  maxLength={60}
                  value={tipoNome}
                  onChange={(e) => setTipoNome(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cad-tipo-desc">Descrição</label>
                <input
                  id="cad-tipo-desc"
                  name="descricao"
                  type="text"
                  maxLength={200}
                  value={tipoDesc}
                  onChange={(e) => setTipoDesc(e.target.value)}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary">
                  {tipoEditId ? 'Salvar Tipo' : 'Adicionar Tipo'}
                </button>
                {tipoEditId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setTipoEditId(null);
                      setTipoNome('');
                      setTipoDesc('');
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </form>

          <div tabIndex={0} role="region" aria-labelledby="cap-cad-tipos" className="table-wrapper">
            <table className="data-table">
              <caption id="cap-cad-tipos">Tipos de equipamento (RF 05 — remoção bloqueada se houver unidades)</caption>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Descrição</th>
                  <th>Unidades</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {tipos.map((t) => (
                  <tr key={t.idTipo}>
                    <th>{t.nome}</th>
                    <td data-label="Descrição">{t.descricao || '—'}</td>
                    <td data-label="Unidades">{t.totalUnidades}</td>
                    <td data-label="Ações">
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setTipoEditId(t.idTipo);
                            setTipoNome(t.nome);
                            setTipoDesc(t.descricao || '');
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => excluirTipo(t.idTipo)}
                        >
                          Remover
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. SALAS */}
      {secao === 'salas' && (
        <div>
          <form onSubmit={salvarSala} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-sala-nome">Nome da sala *</label>
                <input
                  id="cad-sala-nome"
                  name="nome"
                  type="text"
                  required
                  maxLength={60}
                  value={salaNome}
                  onChange={(e) => setSalaNome(e.target.value)}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary">
                  {salaEditId ? 'Salvar Sala' : 'Cadastrar Sala'}
                </button>
                {salaEditId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSalaEditId(null);
                      setSalaNome('');
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </form>

          <div tabIndex={0} role="region" aria-labelledby="cap-cad-salas" className="table-wrapper">
            <table className="data-table">
              <caption id="cap-cad-salas">Salas cadastradas (RF 03)</caption>
              <thead>
                <tr>
                  <th>Sala</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {salas.map((s) => (
                  <tr key={s.idSala}>
                    <th>{s.nome}</th>
                    <td data-label="Situação">
                      {s.ativa ? <span className="badge badge-ok">✓ Ativa</span> : <span className="badge badge-neutral">Inativa</span>}
                    </td>
                    <td data-label="Ações">
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setSalaEditId(s.idSala);
                            setSalaNome(s.nome);
                            setSalaAtiva(s.ativa);
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => alternarSala(s)}
                        >
                          {s.ativa ? 'Desativar' : 'Ativar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. DISCIPLINAS */}
      {secao === 'disciplinas' && (
        <div>
          <form onSubmit={salvarDisciplina} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-disc-cod">Código *</label>
                <input
                  id="cad-disc-cod"
                  name="codigo"
                  type="text"
                  required
                  maxLength={20}
                  spellCheck={false}
                  value={discCodigo}
                  onChange={(e) => setDiscCodigo(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cad-disc-nome">Nome da disciplina *</label>
                <input
                  id="cad-disc-nome"
                  name="nome"
                  type="text"
                  required
                  maxLength={120}
                  value={discNome}
                  onChange={(e) => setDiscNome(e.target.value)}
                />
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary">
                  {discEditId ? 'Salvar Disciplina' : 'Cadastrar Disciplina'}
                </button>
                {discEditId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setDiscEditId(null);
                      setDiscCodigo('');
                      setDiscNome('');
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </form>

          <div tabIndex={0} role="region" aria-labelledby="cap-cad-disc" className="table-wrapper">
            <table className="data-table">
              <caption id="cap-cad-disc">Disciplinas cadastradas (RF 04)</caption>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nome</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {disciplinas.map((d) => (
                  <tr key={d.idDisciplina}>
                    <th>{d.codigo}</th>
                    <td data-label="Nome">{d.nome}</td>
                    <td data-label="Ações">
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setDiscEditId(d.idDisciplina);
                            setDiscCodigo(d.codigo);
                            setDiscNome(d.nome);
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => excluirDisciplina(d.idDisciplina)}
                        >
                          Remover
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. USUÁRIOS */}
      {secao === 'usuarios' && (
        <div>
          <form onSubmit={salvarUsuario} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-usr-nome">Nome completo *</label>
                <input
                  id="cad-usr-nome"
                  name="nome"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={120}
                  value={usrNome}
                  onChange={(e) => setUsrNome(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cad-usr-email">E-mail *</label>
                <input
                  id="cad-usr-email"
                  name="email"
                  type="email"
                  spellCheck={false}
                  required
                  maxLength={120}
                  value={usrEmail}
                  onChange={(e) => setUsrEmail(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cad-usr-senha">
                  {usrEditId ? 'Nova senha (opcional)' : 'Senha inicial *'}
                </label>
                <input
                  id="cad-usr-senha"
                  name="senha"
                  type="password"
                  autoComplete="new-password"
                  required={!usrEditId}
                  value={usrSenha}
                  onChange={(e) => setUsrSenha(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="cad-usr-perfil">Perfil *</label>
                <select
                  id="cad-usr-perfil"
                  name="perfil"
                  value={usrPerfil}
                  onChange={(e) => setUsrPerfil(e.target.value)}
                >
                  <option value="PROFESSOR">Professor</option>
                  <option value="RESPONSAVEL_TI">Responsável de TI</option>
                  <option value="ADMINISTRADOR">Administrador</option>
                </select>
              </div>
              <div className="btn-group">
                <button type="submit" className="btn btn-primary">
                  {usrEditId ? 'Salvar Usuário' : 'Cadastrar Usuário'}
                </button>
                {usrEditId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setUsrEditId(null);
                      setUsrNome('');
                      setUsrEmail('');
                      setUsrSenha('');
                      setUsrPerfil('PROFESSOR');
                    }}
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          </form>

          <div tabIndex={0} role="region" aria-labelledby="cap-cad-usr" className="table-wrapper">
            <table className="data-table">
              <caption id="cap-cad-usr">Usuários do sistema (RF 01 — desativação bloqueia acesso mantendo histórico)</caption>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.idUsuario}>
                    <th>{u.nome}</th>
                    <td data-label="E-mail">{u.email}</td>
                    <td data-label="Perfil">{u.perfil}</td>
                    <td data-label="Situação">
                      {u.ativo ? <span className="badge badge-ok">✓ Ativo</span> : <span className="badge badge-neutral">Inativo</span>}
                    </td>
                    <td data-label="Ações">
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setUsrEditId(u.idUsuario);
                            setUsrNome(u.nome);
                            setUsrEmail(u.email);
                            setUsrSenha('');
                            setUsrPerfil(u.perfil);
                            setUsrAtivo(u.ativo);
                          }}
                        >
                          Editar
                        </button>
                        {u.idUsuario !== usuarioLogado.idUsuario && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => alternarUsuario(u)}
                          >
                            {u.ativo ? 'Desativar' : 'Reativar'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
