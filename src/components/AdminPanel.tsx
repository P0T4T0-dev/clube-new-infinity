'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export function AdminPanel({ clubes, eventos, perfis, solicitacoes, onUpdate }: any) {
  const [tagClube, setTagClube] = useState('');
  const [descClube, setDescClube] = useState('');
  const [minTrofeus, setMinTrofeus] = useState('0');
  const [tituloEvento, setTituloEvento] = useState('');
  const [premioEvento, setPremioEvento] = useState('');
  const [atualizandoMes, setAtualizandoMes] = useState(false);

  async function adicionarClube(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/brawl?type=clubs&tag=${tagClube.replace('#', '')}`);
    const data = await res.json();
    if (data.error) return alert('TAG de clube não encontrada!');

    await supabase.from('clubes').insert({
      tag: data.tag,
      nome: data.name,
      descricao: descClube || 'Clube oficial da família New Infinity.',
      min_trofeus: Number(minTrofeus) || data.requiredTrophies,
    });
    setTagClube('');
    setDescClube('');
    setMinTrofeus('0');
    onUpdate();
    alert('Clube salvo!');
  }

  async function editarClube(c: any) {
    const novaDesc = prompt('Nova descrição para o card do clube:', c.descricao);
    if (novaDesc === null) return;
    const novosTrofeus = prompt('Troféus mínimos necessários:', String(c.min_trofeus));
    if (novosTrofeus === null) return;

    await supabase.from('clubes').update({
      descricao: novaDesc,
      min_trofeus: Number(novosTrofeus) || 0,
    }).eq('id', c.id);
    onUpdate();
  }

  async function excluirClube(id: string, nome: string) {
    if (!confirm(`Tem certeza que deseja excluir o clube ${nome}?`)) return;
    await supabase.from('clubes').delete().eq('id', id);
    onUpdate();
  }

  async function iniciarNovoMesSAM() {
    if (!confirm('Isso vai salvar os troféus ATUAIS de todos os membros como base do início do mês (0%). Deseja continuar?')) return;
    setAtualizandoMes(true);
    for (const p of perfis) {
      if (!p.player_tag || p.player_tag.includes('SEM_TAG') || p.player_tag.includes('PENDENTE')) continue;
      const res = await fetch(`/api/brawl?type=players&tag=${p.player_tag.replace('#', '')}`);
      const bData = await res.json();
      if (!bData.error && bData.trophies) {
        await supabase.from('profiles').update({
          score_meta: bData.trophies,
          score_atual: bData.trophies,
        }).eq('id', p.id);
      }
    }
    setAtualizandoMes(false);
    onUpdate();
    alert('Novo mês SAM iniciado com sucesso para todos os membros!');
  }

  async function editarTrofeusIniciais(id: string, atual: number) {
    const novoInicio = prompt('Troféus de início do mês deste membro:', String(atual));
    if (novoInicio === null) return;
    await supabase.from('profiles').update({ score_meta: Number(novoInicio) || 1000 }).eq('id', id);
    onUpdate();
  }

  async function criarEvento(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('eventos').insert({ titulo: tituloEvento, premio: premioEvento });
    setTituloEvento('');
    setPremioEvento('');
    onUpdate();
  }

  async function definirGanhador(id: string) {
    const ganhador = prompt('Nome do ganhador:');
    if (!ganhador) return;
    await supabase.from('eventos').update({ ganhador, status: 'FINALIZADO' }).eq('id', id);
    onUpdate();
  }

  return (
    <section className="space-y-6">
      <h2 className="text-xl sm:text-2xl font-bold text-fuchsia-400">Painel da Presidente</h2>

      <div className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-xl space-y-4">
        <h3 className="font-bold">Gerenciar Clubes</h3>
        <form onSubmit={adicionarClube} className="grid sm:grid-cols-3 gap-2">
          <input type="text" required placeholder="TAG do Clube (ex: #82GCY0VCL)" value={tagClube} onChange={(e) => setTagClube(e.target.value)} className="bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm uppercase" />
          <input type="text" required placeholder="Sua descrição personalizada" value={descClube} onChange={(e) => setDescClube(e.target.value)} className="bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <input type="number" placeholder="Mín. troféus" value={minTrofeus} onChange={(e) => setMinTrofeus(e.target.value)} className="bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm w-full" />
            <button type="submit" className="bg-purple-600 px-4 py-2 rounded-lg font-bold text-sm cursor-pointer shrink-0">Salvar</button>
          </div>
        </form>

        {(clubes || []).map((c: any) => (
          <div key={c.id} className="flex flex-wrap justify-between items-center gap-2 bg-[#070312] p-3.5 rounded-lg text-sm">
            <div>
              <p className="font-bold text-fuchsia-400">{c.nome} ({c.tag}) • 🏆 {c.min_trofeus?.toLocaleString('pt-BR')}</p>
              <p className="text-xs text-purple-200/70 mt-0.5">{c.descricao}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => editarClube(c)} className="bg-purple-600/30 border border-purple-500/50 text-purple-200 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Editar</button>
              <button onClick={() => excluirClube(c.id, c.nome)} className="bg-red-600/30 border border-red-500/50 text-red-300 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Excluir</button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-xl space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h3 className="font-bold">Score de Atividade Mensal (SAM)</h3>
            <p className="text-xs text-purple-300/60">Base de troféus de início do mês de cada membro</p>
          </div>
          <button
            onClick={iniciarNovoMesSAM}
            disabled={atualizandoMes}
            className="bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer"
          >
            {atualizandoMes ? 'Sincronizando...' : '🔄 Iniciar Novo Mês'}
          </button>
        </div>

        {perfis.map((p: any) => (
          <div key={p.id} className="flex justify-between items-center gap-2 bg-[#070312] p-3 rounded-lg text-xs sm:text-sm">
            <span className="truncate"><b>{p.player_name}</b> ({p.player_tag}) • Início: 🏆 {(p.score_meta || 0).toLocaleString('pt-BR')}</span>
            <button onClick={() => editarTrofeusIniciais(p.id, p.score_meta)} className="bg-purple-600/40 border border-purple-500/50 px-2.5 py-1 rounded text-xs font-bold cursor-pointer shrink-0">Ajustar Início</button>
          </div>
        ))}
      </div>

      <div className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-xl space-y-3">
        <h3 className="font-bold">Eventos</h3>
        <form onSubmit={criarEvento} className="flex flex-wrap gap-2">
          <input type="text" required placeholder="Nome do Evento" value={tituloEvento} onChange={(e) => setTituloEvento(e.target.value)} className="bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm flex-1" />
          <input type="text" required placeholder="Prêmio" value={premioEvento} onChange={(e) => setPremioEvento(e.target.value)} className="bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm flex-1" />
          <button type="submit" className="bg-fuchsia-600 px-4 py-2 rounded-lg font-bold text-sm cursor-pointer">+ Criar</button>
        </form>
        {eventos.map((ev: any) => (
          <div key={ev.id} className="flex justify-between bg-[#070312] p-3 rounded-lg text-xs sm:text-sm">
            <span>{ev.titulo} — Ganhador: <b>{ev.ganhador}</b></span>
            <button onClick={() => definirGanhador(ev.id)} className="text-fuchsia-400 underline cursor-pointer">Editar Ganhador</button>
          </div>
        ))}
      </div>

      <div className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-xl space-y-2">
        <h3 className="font-bold">Pedidos para Entrar</h3>
        {solicitacoes.map((s: any) => (
          <div key={s.id} className="bg-[#070312] p-3 rounded-lg text-xs sm:text-sm flex justify-between">
            <span><b>{s.player_name}</b> ({s.player_tag}) • 🏆 {s.trofeus}</span>
            <span className="text-fuchsia-400 font-bold">{s.clube_desejado}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
