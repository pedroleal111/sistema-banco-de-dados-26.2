import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { formatarPerfil } from '../App.jsx';
import { renderStatusEmprestimo } from './EmprestimosPanel.jsx';

function isoDataOffset(diasOffset) {
  const d = new Date();
  d.setDate(d.getDate() + diasOffset);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

function formatarOperacao(op) {
  if (op === 'REGISTRO') return 'Solicitação';
  if (op === 'RETIRADA') return 'Retirada';
  if (op === 'DEVOLUCAO') return 'Devolução';
  if (op === 'CANCELAMENTO') return 'Cancelamento';
  return op;
}

export default function RelatoriosPanel() {
  const [relatorioAtivo, setRelatorioAtivo] = useState('ativos');
  const [inicio, setInicio] = useState(isoDataOffset(-30));
  const [fim, setFim] = useState(isoDataOffset(0));
  const [idEmpBusca, setIdEmpBusca] = useState('1');

  const [dados, setDados] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  async function executarConsulta(tipo = relatorioAtivo) {
    setCarregando(true);
    setErro('');
    try {
      let resp = [];
      if (tipo === 'disponibilidade') {
        resp = await apiFetch('/api/relatorios/disponibilidade');
      } else if (tipo === 'manutencao') {
        resp = await apiFetch('/api/relatorios/manutencao');
      } else if (tipo === 'ativos') {
        resp = await apiFetch('/api/relatorios/ativos');
      } else if (tipo === 'atrasados') {
        resp = await apiFetch('/api/relatorios/atrasados');
      } else if (tipo === 'periodo') {
        resp = await apiFetch(`/api/relatorios/periodo?inicio=${inicio}&fim=${fim}`);
      } else if (tipo === 'professor') {
        resp = await apiFetch(`/api/relatorios/por-professor?inicio=${inicio}&fim=${fim}`);
      } else if (tipo === 'historico') {
        resp = await apiFetch(`/api/emprestimos/${Number(idEmpBusca)}/historico`);
      }
      setDados(resp);
    } catch (err) {
      setErro(err.message);
      setDados([]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    executarConsulta(relatorioAtivo);
  }, [relatorioAtivo]);

  const opcoes = [
    { id: 'ativos', rotulo: 'Empréstimos Ativos' },
    { id: 'atrasados', rotulo: 'Em Atraso' },
    { id: 'periodo', rotulo: 'Por Período' },
    { id: 'professor', rotulo: 'Por Professor' },
    { id: 'manutencao', rotulo: 'Em Manutenção' },
    { id: 'disponibilidade', rotulo: 'Disponibilidade' },
    { id: 'historico', rotulo: 'Histórico por Nº' }
  ];

  return (
    <section className="card" aria-labelledby="rel-heading">
      <div className="card-header">
        <h2 id="rel-heading">Relatórios e Consultas</h2>
      </div>

      <nav className="subnav" aria-label="Seleção de relatório">
        {opcoes.map((op) => (
          <button
            key={op.id}
            type="button"
            className={`btn btn-sm ${relatorioAtivo === op.id ? 'btn-primary' : 'btn-secondary'}`}
            aria-current={relatorioAtivo === op.id ? 'true' : undefined}
            onClick={() => setRelatorioAtivo(op.id)}
          >
            {op.rotulo}
          </button>
        ))}
      </nav>

      {(relatorioAtivo === 'periodo' || relatorioAtivo === 'professor') && (
        <search style={{ marginBlockEnd: '1rem' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executarConsulta();
            }}
            method="get"
            action="/api/relatorios"
          >
            <div className="form-grid">
              <div className="field">
                <label htmlFor="rel-inicio">Data inicial</label>
                <input
                  id="rel-inicio"
                  name="inicio"
                  type="date"
                  required
                  value={inicio}
                  onChange={(e) => setInicio(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="rel-fim">Data final</label>
                <input
                  id="rel-fim"
                  name="fim"
                  type="date"
                  required
                  value={fim}
                  onChange={(e) => setFim(e.target.value)}
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={carregando}>
                  Buscar
                </button>
              </div>
            </div>
          </form>
        </search>
      )}

      {relatorioAtivo === 'historico' && (
        <search style={{ marginBlockEnd: '1rem' }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executarConsulta('historico');
            }}
            method="get"
            action="/api/emprestimos"
          >
            <div className="form-grid">
              <div className="field">
                <label htmlFor="rel-id-emp">Número do empréstimo</label>
                <input
                  id="rel-id-emp"
                  name="idEmprestimo"
                  type="text"
                  inputMode="numeric"
                  pattern="\d+"
                  required
                  value={idEmpBusca}
                  onChange={(e) => setIdEmpBusca(e.target.value)}
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={carregando}>
                  Consultar
                </button>
              </div>
            </div>
          </form>
        </search>
      )}

      {erro && (
        <div className="banner banner-error" role="alert">
          <span>{erro}</span>
        </div>
      )}

      {relatorioAtivo === 'ativos' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r15" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r15">Empréstimos reservados ou em andamento</caption>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data</th>
                <th>Professor</th>
                <th>Equipamento</th>
                <th>Sala</th>
                <th>Disciplina</th>
                <th>Saída</th>
                <th>Devolução Prevista</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idEmprestimo}>
                  <th>#{r.idEmprestimo}</th>
                  <td data-label="Data">{r.dataEmprestimo}</td>
                  <td data-label="Professor">{r.professor}</td>
                  <td data-label="Equipamento">{r.equipamento}</td>
                  <td data-label="Sala">{r.sala}</td>
                  <td data-label="Disciplina">{r.disciplinaCodigo} — {r.disciplina}</td>
                  <td data-label="Saída">{r.horaSaida?.slice(0, 5)}</td>
                  <td data-label="Devolução Prevista">{r.devolucaoPrevista?.slice(0, 5)}</td>
                  <td data-label="Situação">{renderStatusEmprestimo(r.status, r.atrasado)}</td>
                </tr>
              ))}
              {!carregando && dados.length === 0 && (
                <tr><td colSpan={9}>Nenhum empréstimo ativo no momento.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {relatorioAtivo === 'atrasados' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r16" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r16">Equipamentos retirados com horário de devolução ultrapassado</caption>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data</th>
                <th>Professor</th>
                <th>Equipamento</th>
                <th>Sala</th>
                <th>Disciplina</th>
                <th>Devolução Prevista</th>
                <th>Tempo de Atraso</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idEmprestimo}>
                  <th>#{r.idEmprestimo}</th>
                  <td data-label="Data">{r.dataEmprestimo}</td>
                  <td data-label="Professor">{r.professor}</td>
                  <td data-label="Equipamento">{r.equipamento}</td>
                  <td data-label="Sala">{r.sala}</td>
                  <td data-label="Disciplina">{r.disciplinaCodigo} — {r.disciplina}</td>
                  <td data-label="Devolução Prevista">{r.devolucaoPrevista?.slice(0, 5)}</td>
                  <td data-label="Tempo de Atraso">
                    <span className="badge badge-danger">! {r.minutosAtraso} min</span>
                  </td>
                </tr>
              ))}
              {!carregando && dados.length === 0 && (
                <tr><td colSpan={8}>Nenhum equipamento em atraso no momento.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {relatorioAtivo === 'periodo' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r17" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r17">Empréstimos realizados no período selecionado</caption>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data</th>
                <th>Professor</th>
                <th>Equipamento</th>
                <th>Disciplina</th>
                <th>Sala</th>
                <th>Saída</th>
                <th>Prevista</th>
                <th>Devolução Real</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idEmprestimo}>
                  <th>#{r.idEmprestimo}</th>
                  <td data-label="Data">{r.dataEmprestimo}</td>
                  <td data-label="Professor">{r.professor}</td>
                  <td data-label="Equipamento">{r.equipamento}</td>
                  <td data-label="Disciplina">{r.disciplinaCodigo} — {r.disciplina}</td>
                  <td data-label="Sala">{r.sala}</td>
                  <td data-label="Saída">{r.horaSaida?.slice(0, 5)}</td>
                  <td data-label="Prevista">{r.devolucaoPrevista?.slice(0, 5)}</td>
                  <td data-label="Devolução Real">{r.devolucaoReal ? r.devolucaoReal.replace('T', ' ').slice(0, 16) : '—'}</td>
                  <td data-label="Situação">{renderStatusEmprestimo(r.situacao, r.emAtraso)}</td>
                </tr>
              ))}
              {!carregando && dados.length === 0 && (
                <tr><td colSpan={10}>Nenhum empréstimo encontrado neste período.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {relatorioAtivo === 'professor' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r18" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r18">Quantidade de empréstimos e devoluções fora do horário por professor</caption>
            <thead>
              <tr>
                <th>Professor</th>
                <th>E-mail</th>
                <th>Conta</th>
                <th>Empréstimos</th>
                <th>Devolvidos com Atraso</th>
                <th>Em Atraso Agora</th>
                <th>Cancelados</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idProfessor}>
                  <th>{r.professor}</th>
                  <td data-label="E-mail">{r.email}</td>
                  <td data-label="Conta">
                    {r.ativo ? <span className="badge badge-ok">✓ Ativa</span> : <span className="badge badge-neutral">Inativa</span>}
                  </td>
                  <td data-label="Empréstimos"><strong>{r.quantidadeEmprestimos}</strong></td>
                  <td data-label="Devolvidos com Atraso">
                    {r.devolucoesAposPrevisto > 0 ? (
                      <span className="badge badge-warn">! {r.devolucoesAposPrevisto}</span>
                    ) : (
                      0
                    )}
                  </td>
                  <td data-label="Em Atraso Agora">
                    {r.atrasosEmAberto > 0 ? (
                      <span className="badge badge-danger">! {r.atrasosEmAberto}</span>
                    ) : (
                      0
                    )}
                  </td>
                  <td data-label="Cancelados">{r.quantidadeCancelados}</td>
                </tr>
              ))}
              {!carregando && dados.length === 0 && (
                <tr><td colSpan={7}>Nenhum professor cadastrado.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {relatorioAtivo === 'manutencao' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r14" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r14">Unidades atualmente fora de uso para manutenção</caption>
            <thead>
              <tr>
                <th>Patrimônio</th>
                <th>Tipo de Equipamento</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idEquipamento}>
                  <th>{r.identificacao}</th>
                  <td data-label="Tipo">{r.tipoEquipamento}</td>
                  <td data-label="Situação"><span className="badge badge-warn">⚙ Em manutenção</span></td>
                </tr>
              ))}
              {!carregando && dados.length === 0 && (
                <tr><td colSpan={3}>Nenhum equipamento em manutenção no momento.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {relatorioAtivo === 'disponibilidade' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r13" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r13">Resumo do acervo por categoria de equipamento</caption>
            <thead>
              <tr>
                <th>Equipamento</th>
                <th>Total</th>
                <th>Disponíveis</th>
                <th>Reservados</th>
                <th>Em uso</th>
                <th>Em manutenção</th>
                <th>Inativos</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idTipo}>
                  <th>{r.tipoEquipamento}</th>
                  <td data-label="Total">{r.totalUnidades}</td>
                  <td data-label="Disponíveis"><strong>{r.disponiveis}</strong></td>
                  <td data-label="Reservados">{r.reservadas}</td>
                  <td data-label="Em uso">{r.emprestadas}</td>
                  <td data-label="Em manutenção">{r.emManutencao}</td>
                  <td data-label="Inativos">{r.inativas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {relatorioAtivo === 'historico' && (
        <div tabIndex={0} role="region" aria-labelledby="cap-r19" className="table-wrapper">
          <table className="data-table">
            <caption id="cap-r19">Movimentações registradas para o empréstimo #{idEmpBusca}</caption>
            <thead>
              <tr>
                <th>Etapa</th>
                <th>Data</th>
                <th>Hora</th>
                <th>Responsável</th>
                <th>Perfil</th>
              </tr>
            </thead>
            <tbody>
              {dados.map((r) => (
                <tr key={r.idHistorico}>
                  <th>{formatarOperacao(r.operacao)}</th>
                  <td data-label="Data">{r.dataOperacao}</td>
                  <td data-label="Hora">{r.horaOperacao}</td>
                  <td data-label="Responsável">{r.usuarioExecutor}</td>
                  <td data-label="Perfil">{formatarPerfil(r.perfilExecutor)}</td>
                </tr>
              ))}
              {!carregando && dados.length === 0 && (
                <tr><td colSpan={5}>Nenhum registro encontrado para este número de empréstimo.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
