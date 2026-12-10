import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api.js';

function hojeIso() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

export function renderStatusEmprestimo(status, atrasado) {
  if (status === 'PENDENTE') {
    return <span className="badge badge-warn">◷ Pendente (Reservado)</span>;
  }
  if (status === 'RETIRADO') {
    return atrasado ? (
      <span className="badge badge-danger">! Retirado (EM ATRASO)</span>
    ) : (
      <span className="badge badge-info">● Retirado (Em Aula)</span>
    );
  }
  if (status === 'FINALIZADO') {
    return atrasado ? (
      <span className="badge badge-warn">✓ Finalizado (Com atraso)</span>
    ) : (
      <span className="badge badge-ok">✓ Finalizado</span>
    );
  }
  if (status === 'CANCELADO') {
    return <span className="badge badge-neutral">✕ Cancelado</span>;
  }
  return <span className="badge badge-neutral">{status}</span>;
}

export default function EmprestimosPanel({ usuario, tipoPreSelecionado, onLimparPreSelecao }) {
  const [emprestimos, setEmprestimos] = useState([]);
  const [disponibilidade, setDisponibilidade] = useState([]);
  const [salas, setSalas] = useState([]);
  const [disciplinas, setDisciplinas] = useState([]);
  const [professores, setProfessores] = useState([]);

  const [idProfessor, setIdProfessor] = useState('');
  const [idTipo, setIdTipo] = useState('');
  const [idSala, setIdSala] = useState('');
  const [idDisciplina, setIdDisciplina] = useState('');
  const [dataEmprestimo, setDataEmprestimo] = useState(hojeIso());
  const [horaSaida, setHoraSaida] = useState('08:00');
  const [devolucaoPrevista, setDevolucaoPrevista] = useState('11:40');

  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Modal nativo <dialog> para Etapa 2 (Retirada com confirmação de responsabilidade)
  const retiradaDialogRef = useRef(null);
  const [empRetirada, setEmpRetirada] = useState(null);
  const [termoAceito, setTermoAceito] = useState(false);

  // Modal nativo <dialog> para Consulta do Histórico (RF 19)
  const historicoDialogRef = useRef(null);
  const [empHistoricoId, setEmpHistoricoId] = useState(null);
  const [historicoItens, setHistoricoItens] = useState([]);

  const podeEscolherProfessor = usuario.perfil !== 'PROFESSOR';

  async function carregarTudo() {
    try {
      const promessas = [
        apiFetch('/api/emprestimos'),
        apiFetch('/api/relatorios/disponibilidade'),
        apiFetch('/api/salas?somenteAtivas=true'),
        apiFetch('/api/disciplinas')
      ];
      if (podeEscolherProfessor) {
        promessas.push(apiFetch('/api/usuarios/professores'));
      }
      const [listaEmp, listaDisp, listaSalas, listaDisc, listaProf] = await Promise.all(promessas);
      setEmprestimos(listaEmp);
      setDisponibilidade(listaDisp);
      setSalas(listaSalas);
      setDisciplinas(listaDisc);
      if (listaProf) {
        setProfessores(listaProf);
        if (!idProfessor && listaProf.length > 0) {
          const profPadrao = listaProf.find((p) => p.perfil === 'PROFESSOR') || listaProf[0];
          setIdProfessor(String(profPadrao.idUsuario));
        }
      }
      if (!idTipo && listaDisp.length > 0) {
        const comEstoque = listaDisp.find((t) => t.disponiveis > 0) || listaDisp[0];
        setIdTipo(String(comEstoque.idTipo));
      }
      if (!idSala && listaSalas.length > 0) {
        setIdSala(String(listaSalas[0].idSala));
      }
      if (!idDisciplina && listaDisc.length > 0) {
        setIdDisciplina(String(listaDisc[0].idDisciplina));
      }
    } catch (err) {
      setErro(err.message);
    }
  }

  useEffect(() => {
    carregarTudo();
  }, []);

  useEffect(() => {
    if (tipoPreSelecionado) {
      setIdTipo(String(tipoPreSelecionado));
      if (onLimparPreSelecao) onLimparPreSelecao();
    }
  }, [tipoPreSelecionado]);

  const tipoAtual = disponibilidade.find((d) => String(d.idTipo) === String(idTipo));

  async function registrarEmprestimo(e) {
    e.preventDefault();
    setErro('');
    setMensagem('');
    setEnviando(true);
    try {
      const payload = {
        idProfessor: podeEscolherProfessor ? Number(idProfessor) : undefined,
        idTipo: Number(idTipo),
        idSala: Number(idSala),
        idDisciplina: Number(idDisciplina),
        dataEmprestimo,
        horaSaida: horaSaida.length === 5 ? `${horaSaida}:00` : horaSaida,
        devolucaoPrevista: devolucaoPrevista.length === 5 ? `${devolucaoPrevista}:00` : devolucaoPrevista
      };
      const criado = await apiFetch('/api/emprestimos', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setMensagem(
        `Empréstimo #${criado.idEmprestimo} registrado! O banco selecionou e reservou automaticamente a unidade ${criado.equipamento}.`
      );
      await carregarTudo();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  function abrirModalRetirada(emp) {
    setEmpRetirada(emp);
    setTermoAceito(false);
    setErro('');
    retiradaDialogRef.current?.showModal();
  }

  async function confirmarRetiradaSubmit(e) {
    e.preventDefault();
    if (!empRetirada) return;
    setEnviando(true);
    setErro('');
    try {
      await apiFetch(`/api/emprestimos/${empRetirada.idEmprestimo}/retirada`, {
        method: 'POST',
        body: JSON.stringify({ confirmarResponsabilidade: termoAceito })
      });
      retiradaDialogRef.current?.close();
      setMensagem(`Retirada do empréstimo #${empRetirada.idEmprestimo} confirmada! Equipamento marcado como EMPRESTADO.`);
      await carregarTudo();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function registrarDevolucao(emp) {
    setErro('');
    setMensagem('');
    try {
      await apiFetch(`/api/emprestimos/${emp.idEmprestimo}/devolucao`, { method: 'POST' });
      setMensagem(`Devolução do empréstimo #${emp.idEmprestimo} registrada! Unidade ${emp.equipamentoIdentificacao} voltou para DISPONÍVEL.`);
      await carregarTudo();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function cancelarEmprestimo(emp) {
    setErro('');
    setMensagem('');
    try {
      await apiFetch(`/api/emprestimos/${emp.idEmprestimo}/cancelamento`, { method: 'POST' });
      setMensagem(`Empréstimo #${emp.idEmprestimo} cancelado. Unidade ${emp.equipamentoIdentificacao} liberada para DISPONÍVEL.`);
      await carregarTudo();
    } catch (err) {
      setErro(err.message);
    }
  }

  async function abrirHistorico(idEmprestimo) {
    setErro('');
    try {
      const lista = await apiFetch(`/api/emprestimos/${idEmprestimo}/historico`);
      setEmpHistoricoId(idEmprestimo);
      setHistoricoItens(lista);
      historicoDialogRef.current?.showModal();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <div>
      {erro && (
        <div className="banner banner-error" role="alert">
          <span>{erro}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setErro('')}>
            Fechar
          </button>
        </div>
      )}
      {mensagem && (
        <div className="banner banner-ok" role="status" aria-live="polite">
          <span>{mensagem}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMensagem('')}>
            OK
          </button>
        </div>
      )}

      {/* Etapa 1: Registro rápido (RF 08 & RNF 29) */}
      <section className="card" aria-labelledby="novo-emp-title">
        <div className="card-header">
          <h2 id="novo-emp-title">Etapa 1 — Solicitar / Registrar Empréstimo (Procedure sp_registrar_emprestimo)</h2>
        </div>
        <p style={{ marginBlockStart: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Escolha apenas o <strong>tipo de equipamento</strong>; o MySQL seleciona automaticamente uma unidade disponível com bloqueio transacional (<code>FOR UPDATE</code>) e a reserva.
        </p>

        {tipoAtual?.alertaIndisponibilidade && (
          <div className="banner banner-warn" role="alert">
            <span>
              <strong>Alerta (RF 11):</strong> O tipo <strong>{tipoAtual.tipoEquipamento}</strong> não possui nenhuma unidade disponível no momento.
            </span>
          </div>
        )}

        <form onSubmit={registrarEmprestimo} method="post" action="/api/emprestimos" aria-labelledby="novo-emp-title">
          <div className="form-grid">
            {podeEscolherProfessor && (
              <div className="field">
                <label htmlFor="emp-prof">Professor responsável *</label>
                <select
                  id="emp-prof"
                  name="idProfessor"
                  required
                  value={idProfessor}
                  onChange={(e) => setIdProfessor(e.target.value)}
                >
                  {professores.map((p) => (
                    <option key={p.idUsuario} value={p.idUsuario}>
                      {p.nome} ({p.perfil})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label htmlFor="emp-tipo">Tipo de equipamento *</label>
              <select
                id="emp-tipo"
                name="idTipo"
                required
                value={idTipo}
                onChange={(e) => setIdTipo(e.target.value)}
              >
                {disponibilidade.map((t) => (
                  <option key={t.idTipo} value={t.idTipo}>
                    {t.tipoEquipamento} ({t.disponiveis} disp.)
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="emp-sala">Sala *</label>
              <select
                id="emp-sala"
                name="idSala"
                required
                value={idSala}
                onChange={(e) => setIdSala(e.target.value)}
              >
                {salas.map((s) => (
                  <option key={s.idSala} value={s.idSala}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="emp-disc">Disciplina *</label>
              <select
                id="emp-disc"
                name="idDisciplina"
                required
                value={idDisciplina}
                onChange={(e) => setIdDisciplina(e.target.value)}
              >
                {disciplinas.map((d) => (
                  <option key={d.idDisciplina} value={d.idDisciplina}>
                    {d.codigo} — {d.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="emp-data">Data da aula *</label>
              <input
                id="emp-data"
                name="dataEmprestimo"
                type="date"
                required
                value={dataEmprestimo}
                onChange={(e) => setDataEmprestimo(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="emp-saida">Horário de saída *</label>
              <input
                id="emp-saida"
                name="horaSaida"
                type="time"
                required
                value={horaSaida}
                onChange={(e) => setHoraSaida(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="emp-prev">Devolução prevista *</label>
              <input
                id="emp-prev"
                name="devolucaoPrevista"
                type="time"
                required
                value={devolucaoPrevista}
                onChange={(e) => setDevolucaoPrevista(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" style={{ inlineSize: '100%' }} disabled={enviando}>
                {enviando ? 'Registrando...' : 'Registrar Empréstimo'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Lista e operações das Etapas 2, 3, Cancelamento e Histórico */}
      <section className="card" aria-labelledby="lista-emp-title">
        <div className="card-header">
          <h2 id="lista-emp-title">
            {usuario.perfil === 'PROFESSOR' ? 'Meus Empréstimos' : 'Gerenciamento de Empréstimos'}
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={carregarTudo}>
            Atualizar Lista
          </button>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="caption-emp" className="table-wrapper">
          <table className="data-table">
            <caption id="caption-emp">
              Movimentações de empréstimo (Etapa 1: Registro · Etapa 2: Retirada · Etapa 3: Devolução · Cancelamento)
            </caption>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Data / Horários</th>
                <th>Professor</th>
                <th>Equipamento Alocado</th>
                <th>Sala / Disciplina</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {emprestimos.map((emp) => (
                <tr key={emp.idEmprestimo}>
                  <th>#{emp.idEmprestimo}</th>
                  <td data-label="Data / Horários">
                    <div><strong>{emp.dataEmprestimo}</strong></div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      Saída: {emp.horaSaida?.slice(0, 5)} · Prev.: {emp.devolucaoPrevista?.slice(0, 5)}
                    </div>
                    {emp.devolucaoReal && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--ok-text)' }}>
                        Dev. real: {emp.devolucaoReal.replace('T', ' ').slice(0, 16)}
                      </div>
                    )}
                  </td>
                  <td data-label="Professor">{emp.professor}</td>
                  <td data-label="Equipamento">{emp.equipamento}</td>
                  <td data-label="Sala / Disciplina">
                    <div>{emp.sala}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {emp.disciplinaCodigo} — {emp.disciplina}
                    </div>
                  </td>
                  <td data-label="Situação">{renderStatusEmprestimo(emp.status, emp.atrasado)}</td>
                  <td data-label="Ações">
                    <div className="btn-group">
                      {emp.status === 'PENDENTE' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => abrirModalRetirada(emp)}
                          >
                            Confirmar Retirada
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => cancelarEmprestimo(emp)}
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                      {emp.status === 'RETIRADO' && (
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => registrarDevolucao(emp)}
                        >
                          Registrar Devolução
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => abrirHistorico(emp.idEmprestimo)}
                      >
                        Histórico
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {emprestimos.length === 0 && (
                <tr>
                  <td colSpan={7}>Nenhum empréstimo encontrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Native <dialog> Modal: Etapa 2 - Retirada e Termo de Responsabilidade (RF 08) */}
      <dialog ref={retiradaDialogRef} aria-labelledby="dlg-retirada-title">
        <div className="dialog-header">
          <h1 id="dlg-retirada-title">
            Etapa 2 — Confirmar Retirada {empRetirada ? `(#${empRetirada.idEmprestimo})` : ''}
          </h1>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => retiradaDialogRef.current?.close()}
          >
            Fechar
          </button>
        </div>
        <form onSubmit={confirmarRetiradaSubmit}>
          <div className="dialog-body">
            {empRetirada && (
              <p style={{ marginBlockStart: 0 }}>
                Unidade reservada: <strong>{empRetirada.equipamento}</strong>
                <br />
                Professor responsável: <strong>{empRetirada.professor}</strong>
                <br />
                Local de uso: <strong>{empRetirada.sala}</strong> ({empRetirada.disciplinaCodigo})
              </p>
            )}
            <div className="checkbox-row">
              <input
                id="chk-responsabilidade"
                name="confirmarResponsabilidade"
                type="checkbox"
                checked={termoAceito}
                onChange={(e) => setTermoAceito(e.target.checked)}
                required
              />
              <label htmlFor="chk-responsabilidade">
                Confirmo a retirada física da unidade e a responsabilidade do professor pela guarda e devolução do equipamento até o horário previsto (RF 08).
              </label>
            </div>
          </div>
          <div className="dialog-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => retiradaDialogRef.current?.close()}
            >
              Voltar
            </button>
            <button type="submit" className="btn btn-primary" disabled={enviando}>
              Confirmar Retirada
            </button>
          </div>
        </form>
      </dialog>

      {/* Native <dialog> Modal: Histórico de Operações do Empréstimo (RF 12 e RF 19) */}
      <dialog ref={historicoDialogRef} aria-labelledby="dlg-hist-title">
        <div className="dialog-header">
          <h1 id="dlg-hist-title">Histórico do Empréstimo #{empHistoricoId} (RF 19)</h1>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => historicoDialogRef.current?.close()}
          >
            Fechar
          </button>
        </div>
        <div className="dialog-body">
          <div tabIndex={0} role="region" aria-labelledby="caption-hist-dlg" className="table-wrapper">
            <table className="data-table">
              <caption id="caption-hist-dlg">
                Auditoria automática gravada na tabela historico_emprestimo
              </caption>
              <thead>
                <tr>
                  <th>Operação</th>
                  <th>Data</th>
                  <th>Hora</th>
                  <th>Executado por</th>
                </tr>
              </thead>
              <tbody>
                {historicoItens.map((h) => (
                  <tr key={h.idHistorico}>
                    <th>{h.operacao}</th>
                    <td data-label="Data">{h.dataOperacao}</td>
                    <td data-label="Hora">{h.horaOperacao}</td>
                    <td data-label="Executado por">
                      {h.usuarioExecutor} ({h.perfilExecutor})
                      {!h.usuarioAtivo && (
                        <span className="badge badge-neutral" style={{ marginInlineStart: '0.4rem' }}>
                          Usuário inativo — histórico preservado
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="dialog-footer">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => historicoDialogRef.current?.close()}
          >
            Concluir
          </button>
        </div>
      </dialog>
    </div>
  );
}
