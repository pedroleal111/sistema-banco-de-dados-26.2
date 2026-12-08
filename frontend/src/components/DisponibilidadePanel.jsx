import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

export default function DisponibilidadePanel({ onSolicitarTipo }) {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  async function carregar() {
    setCarregando(true);
    setErro('');
    try {
      const dados = await apiFetch('/api/relatorios/disponibilidade');
      setItens(dados);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const indisponiveis = itens.filter((i) => i.alertaIndisponibilidade);

  return (
    <section aria-labelledby="disp-heading">
      {erro && (
        <div className="banner banner-error" role="alert">
          <span>{erro}</span>
        </div>
      )}

      {indisponiveis.length > 0 && (
        <div className="banner banner-warn" role="status">
          <span>
            <strong>Alerta de Indisponibilidade (RF 11):</strong> Nenhuma unidade disponível no momento para:{' '}
            {indisponiveis.map((i) => i.tipoEquipamento).join(', ')}.
          </span>
        </div>
      )}

      <div className="grid-cards">
        {itens.map((item) => (
          <article
            key={item.idTipo}
            className={`stat-card ${item.alertaIndisponibilidade ? 'alert-card' : ''}`}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <span className="stat-title">{item.tipoEquipamento}</span>
              {item.alertaIndisponibilidade ? (
                <span className="badge badge-danger">! Esgotado</span>
              ) : (
                <span className="badge badge-ok">✓ Disponível</span>
              )}
            </div>
            <div className="stat-number">
              {item.disponiveis} <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>/ {item.totalUnidades} disp.</span>
            </div>
            <div className="stat-meta">
              Reservadas: {item.reservadas} · Emprestadas: {item.emprestadas} · Manutenção: {item.emManutencao}
            </div>
            {onSolicitarTipo && (
              <div style={{ marginBlockStart: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={item.disponiveis === 0}
                  onClick={() => onSolicitarTipo(item.idTipo)}
                >
                  {item.disponiveis === 0 ? 'Sem unidade livre' : 'Solicitar empréstimo'}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 id="disp-heading">Consulta de Equipamentos Disponíveis por Tipo (RF 13 — View MySQL)</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={carregar} disabled={carregando}>
            {carregando ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="caption-disp" className="table-wrapper">
          <table className="data-table">
            <caption id="caption-disp">
              Resumo consolidado pela view vw_disponibilidade_por_tipo
            </caption>
            <thead>
              <tr>
                <th>Tipo de Equipamento</th>
                <th>Total</th>
                <th>Disponíveis</th>
                <th>Reservadas</th>
                <th>Emprestadas</th>
                <th>Em Manutenção</th>
                <th>Inativas</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((row) => (
                <tr key={row.idTipo}>
                  <th>{row.tipoEquipamento}</th>
                  <td data-label="Total">{row.totalUnidades}</td>
                  <td data-label="Disponíveis"><strong>{row.disponiveis}</strong></td>
                  <td data-label="Reservadas">{row.reservadas}</td>
                  <td data-label="Emprestadas">{row.emprestadas}</td>
                  <td data-label="Em Manutenção">{row.emManutencao}</td>
                  <td data-label="Inativas">{row.inativas}</td>
                  <td data-label="Situação">
                    {row.alertaIndisponibilidade ? (
                      <span className="badge badge-danger">! Indisponível (RF 11)</span>
                    ) : (
                      <span className="badge badge-ok">✓ Com estoque</span>
                    )}
                  </td>
                </tr>
              ))}
              {!carregando && itens.length === 0 && (
                <tr>
                  <td colSpan={8}>Nenhum tipo de equipamento cadastrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
