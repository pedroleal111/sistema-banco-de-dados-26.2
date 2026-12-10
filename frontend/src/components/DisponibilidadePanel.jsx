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
            <strong>Atenção:</strong> Sem unidades disponíveis no momento para{' '}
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
              {item.disponiveis}{' '}
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                de {item.totalUnidades} disponíveis
              </span>
            </div>
            <div className="stat-meta">
              Reservados: {item.reservadas} · Em uso: {item.emprestadas} · Manutenção: {item.emManutencao}
            </div>
            {onSolicitarTipo && (
              <div style={{ marginBlockStart: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={item.disponiveis === 0}
                  onClick={() => onSolicitarTipo(item.idTipo)}
                >
                  {item.disponiveis === 0 ? 'Indisponível' : 'Solicitar empréstimo'}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 id="disp-heading">Disponibilidade por Categoria</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={carregar} disabled={carregando}>
            {carregando ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="caption-disp" className="table-wrapper">
          <table className="data-table">
            <caption id="caption-disp">
              Quantidade de equipamentos por categoria e situação atual
            </caption>
            <thead>
              <tr>
                <th>Equipamento</th>
                <th>Total</th>
                <th>Disponíveis</th>
                <th>Reservados</th>
                <th>Em uso</th>
                <th>Em manutenção</th>
                <th>Inativos</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {itens.map((row) => (
                <tr key={row.idTipo}>
                  <th>{row.tipoEquipamento}</th>
                  <td data-label="Total">{row.totalUnidades}</td>
                  <td data-label="Disponíveis"><strong>{row.disponiveis}</strong></td>
                  <td data-label="Reservados">{row.reservadas}</td>
                  <td data-label="Em uso">{row.emprestadas}</td>
                  <td data-label="Em manutenção">{row.emManutencao}</td>
                  <td data-label="Inativos">{row.inativas}</td>
                  <td data-label="Situação">
                    {row.alertaIndisponibilidade ? (
                      <span className="badge badge-danger">! Indisponível</span>
                    ) : (
                      <span className="badge badge-ok">✓ Disponível</span>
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
