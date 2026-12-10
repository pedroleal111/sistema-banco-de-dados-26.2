import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { formatarPerfil } from '../App.jsx';

function renderBadgeEquipamento(status) {
  switch (status) {
    case 'DISPONIVEL':
      return <span className="badge badge-ok">✓ Disponível</span>;
    case 'RESERVADO':
      return <span className="badge badge-warn">◷ Reservado</span>;
    case 'EMPRESTADO':
      return <span className="badge badge-info">● Em uso</span>;
    case 'MANUTENCAO':
      return <span className="badge badge-warn">⚙ Em manutenção</span>;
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

  const [usuarios, setUsuarios] = useState([]);
  const [salas, setSalas] = useState([]);
  const [disciplinas, setDisciplinas] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [equipamentos, setEquipamentos] = useState([]);

  const [eqEditId, setEqEditId] = useState(null);
  const [eqTipoId, setEqTipoId] = useState('');
  const [eqIdent, setEqIdent] = useState('');
  const [eqStatus, setEqStatus] = useState('DISPONIVEL');

  const [tipoEditId, setTipoEditId] = useState(null);
  const [tipoNome, setTipoNome] = useState('');
  const [tipoDesc, setTipoDesc] = useState('');

  const [salaEditId, setSalaEditId] = useState(null);
  const [salaNome, setSalaNome] = useState('');
  const [salaAtiva, setSalaAtiva] = useState(true);

  const [discEditId, setDiscEditId] = useState(null);
  const [discCodigo, setDiscCodigo] = useState('');
  const [discNome, setDiscNome] = useState('');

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

  async function salvarEquipamento(e) {
    e.preventDefault();
    limparAvisos();
    try {
      const payload = { idTipo: Number(eqTipoId), identificacao: eqIdent, status: eqStatus };
      if (eqEditId) {
        await apiFetch(`/api/equipamentos/${eqEditId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setMensagem('Equipamento atualizado.');
      } else {
        await apiFetch('/api/equipamentos', { method: 'POST', body: JSON.stringify(payload) });
        setMensagem('Equipamento cadastrado com sucesso.');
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
      setMensagem(`Situação do equipamento ${eq.identificacao} atualizada.`);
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

  async function salvarTipo(e) {
    e.preventDefault();
    limparAvisos();
    try {
      const body = JSON.stringify({ nome: tipoNome, descricao: tipoDesc });
      if (tipoEditId) {
        await apiFetch(`/api/tipos-equipamento/${tipoEditId}`, { method: 'PUT', body });
        setMensagem('Categoria atualizada.');
      } else {
        await apiFetch('/api/tipos-equipamento', { method: 'POST', body });
        setMensagem('Categoria cadastrada.');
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
      setMensagem('Categoria removida.');
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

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
        setMensagem('Dados do usuário atualizados.');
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
        setMensagem('Usuário cadastrado com sucesso.');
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
      setMensagem(`Conta de "${u.nome}" ${!u.ativo ? 'reativada' : 'desativada'}.`);
      await carregarDados();
    } catch (err) {
      setErro(err.message);
    }
  }

  const abas = [
    { id: 'equipamentos', rotulo: 'Equipamentos' },
    { id: 'tipos', rotulo: 'Categorias' },
    { id: 'salas', rotulo: 'Salas' },
    { id: 'disciplinas', rotulo: 'Disciplinas' },
    { id: 'usuarios', rotulo: 'Usuários' }
  ];

  return (
    <section className="card" aria-labelledby="cad-heading">
      <div className="card-header">
        <h2 id="cad-heading">Cadastros do Sistema</h2>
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

      {secao === 'equipamentos' && (
        <div>
          <form onSubmit={salvarEquipamento} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-eq-tipo">Categoria *</label>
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
                <label htmlFor="cad-eq-ident">Código de patrimônio *</label>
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
                <label htmlFor="cad-eq-status">Situação inicial *</label>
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
                  {eqEditId ? 'Salvar Alterações' : 'Adicionar Equipamento'}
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
              <caption id="cap-cad-eq">Unidades cadastradas no acervo</caption>
              <thead>
                <tr>
                  <th>Patrimônio</th>
                  <th>Categoria</th>
                  <th>Situação</th>
                  <th>Uso Anterior</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {equipamentos.map((eq) => {
                  const bloqueadoPorEmprestimo = eq.status === 'RESERVADO' || eq.status === 'EMPRESTADO';
                  return (
                    <tr key={eq.idEquipamento}>
                      <th>{eq.identificacao}</th>
                      <td data-label="Categoria">{eq.tipoNome}</td>
                      <td data-label="Situação">{renderBadgeEquipamento(eq.status)}</td>
                      <td data-label="Uso Anterior">{eq.possuiHistoricoEmprestimo ? 'Já utilizado' : 'Nunca emprestado'}</td>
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
                              Liberar uso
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

      {secao === 'tipos' && (
        <div>
          <form onSubmit={salvarTipo} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-tipo-nome">Nome da categoria *</label>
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
                  {tipoEditId ? 'Salvar Categoria' : 'Adicionar Categoria'}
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
              <caption id="cap-cad-tipos">Categorias de equipamentos disponíveis para empréstimo</caption>
              <thead>
                <tr>
                  <th>Categoria</th>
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

      {secao === 'salas' && (
        <div>
          <form onSubmit={salvarSala} style={{ marginBlockEnd: '1.25rem' }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cad-sala-nome">Nome da sala ou laboratório *</label>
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
                  {salaEditId ? 'Salvar Sala' : 'Adicionar Sala'}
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
              <caption id="cap-cad-salas">Salas de aula, laboratórios e auditórios</caption>
              <thead>
                <tr>
                  <th>Local</th>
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
                  {discEditId ? 'Salvar Disciplina' : 'Adicionar Disciplina'}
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
              <caption id="cap-cad-disc">Disciplinas cadastradas</caption>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Disciplina</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {disciplinas.map((d) => (
                  <tr key={d.idDisciplina}>
                    <th>{d.codigo}</th>
                    <td data-label="Disciplina">{d.nome}</td>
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
                  {usrEditId ? 'Nova senha, se desejar alterar' : 'Senha inicial *'}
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
                  {usrEditId ? 'Salvar Usuário' : 'Adicionar Usuário'}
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
              <caption id="cap-cad-usr">Contas de acesso cadastradas</caption>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Conta</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.idUsuario}>
                    <th>{u.nome}</th>
                    <td data-label="E-mail">{u.email}</td>
                    <td data-label="Perfil">{formatarPerfil(u.perfil)}</td>
                    <td data-label="Conta">
                      {u.ativo ? <span className="badge badge-ok">✓ Ativa</span> : <span className="badge badge-neutral">Inativa</span>}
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
