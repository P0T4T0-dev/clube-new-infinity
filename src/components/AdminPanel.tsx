'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export function AdminPanel({ clubes, eventos, perfis, solicitacoes, onUpdate }: any) {
  const [tagClube, setTagClube] = useState('');
  const [descClube, setDescClube] = useState('');
  const [minTrofeus, setMinTrofeus] = useState('0');
  const [tituloEvento, setTituloEvento] = useState('');
  const [premioEvento, setPremioEvento] = useState('');
  const [sincronizando, setSincronizando] = useState(false);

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

  async function iniciarNovoCicloSAM() {
    if (!confirm('Isso vai zerar o Score de TODOS os membros dos clubes cadastrados e iniciar a contagem de 30 dias a partir de agora (0%). Continuar?')) return;
    setSincronizando(true);
    const agora = new Date().toISOString();
    const registros: any[] = [];

    for (const c of clubes || []) {
      const res = await fetch(`/api/brawl?type=clubs&tag=${c.tag.replace('#', '')}`);
      const live = await res.json();
      if (!live.error && Array.isArray(live.members)) {
        for (const m of live.members) {
          const tagLimpa = m.tag || `${c.tag}_${m.name}`;
          registros.push({
            player_tag: tagLimpa,
            player_name: m.name,
            clube_tag: c.tag,
            trofeus_inicio: m.trophies || 0,
            ciclo_inicio: agora,
          });
        }
      }
    }

    if (registros.length > 0) {
      await supabase.from('sam_membros').delete().neq('player_tag', '');
      await supabase.from('sam_membros').upsert(registros);
    }

    setSincronizando(false);
    onUpdate();
    alert(`Ciclo de 30 dias iniciado! ${registros.length} membros registrados a partir de 0%.`);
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

      <div className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-xl space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h3 className="font-bold text-white">Controle do Score Mensal (SAM - 30 Dias)</h3>
            <p className="text-xs text-purple-300/70">Grava os troféus atuais de todos os membros dos clubes como ponto de partida (0%) por 30 dias.</p>
          </div>
          <button
            onClick={iniciarNovoCicloSAM}
            disabled={sincronizando}
            className="bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.4)]"
          >
            {sincronizando ? 'Gravando membros...' : '🔄 Iniciar / Zerar Ciclo SAM Agora'}
          </button>
        </div>
      </div>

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
