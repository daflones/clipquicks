import {useEffect, useState} from 'react';
import {api, Plan} from '../lib/api';
import {ArrowButton, MagicCard} from '../components/MagicCard';

export function PlansAdminPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.plans().then((data) => setPlans(data.plans)).catch((err) => setStatus(err.message));
  }, []);

  function update(id: string, field: 'nome' | 'preco', value: string) {
    setPlans((items) => items.map((item) => item.id === id ? {...item, [field]: field === 'preco' ? Number(value.replace(',', '.')) : value} : item));
  }

  async function save(plan: Plan) {
    setStatus('Publicando…');
    try {
      await api.savePlan(plan);
      setStatus(`Plano “${plan.nome}” publicado. A próxima estimativa usa os novos valores.`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Falha ao publicar.');
    }
  }

  return (
    <div className="admin-page">
      <header className="site-header admin-header">
        <a className="brand" href="#/dashboard"><img src="/clipquick/marca/simbolo.png" alt="" /><span>ClipQuick</span><small>Admin</small></a>
        <nav><a href="#/dashboard">Dashboard</a><a href="#planos">Planos</a></nav>
      </header>
      <main>
        <span className="eyebrow">Administração</span>
        <h1>Planos e preços por ação</h1>
        <p className="section-lead">Revise os valores e os limites antes de publicar. Nesta primeira versão a cobrança é simulada e o histórico fica no backend.</p>
        {status && <p className="status-banner">{status}</p>}
        <div className="plan-grid admin-plans">
          {plans.map((plan) => (
            <MagicCard key={plan.id} className={`plan-card ${plan.recomendado ? 'recommended' : ''}`}>
              {plan.recomendado && <span className="badge">Recomendado</span>}
              <label>Nome do plano<input value={plan.nome} onChange={(event) => update(plan.id, 'nome', event.target.value)} /></label>
              <label>Preço em reais<input value={String(plan.preco)} onChange={(event) => update(plan.id, 'preco', event.target.value)} inputMode="decimal" /></label>
              <dl className="quota-list">
                <dt>Prévias</dt><dd>{plan.quotas.previas}</dd>
                <dt>Exportações</dt><dd>{plan.quotas.exportacoes}</dd>
                <dt>Narrações</dt><dd>{plan.quotas.narracao}</dd>
              </dl>
              <ul>{plan.beneficios.map((item) => <li key={item}>{item}</li>)}</ul>
              <ArrowButton onClick={() => save(plan)}>Publicar versão</ArrowButton>
            </MagicCard>
          ))}
        </div>
      </main>
    </div>
  );
}
