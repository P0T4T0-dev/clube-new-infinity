'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthModal } from '../components/AuthModal';
import { AdminPanel } from '../components/AdminPanel';


export default function Home() {
  const [abaAtiva, setAbaAtiva] = useState<'clubes' | 'eventos' | 'score' | 'perfil' | 'admin'>('clubes');
  const [user, setUser] = useState<any>(null);
  const [perfil, setPerfil] = useState<any>(null);
  const [modalAuth, setModalAuth] = useState(false);

  const [clubes, setClubes] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [solicitacoes, setSolicitacoes] = useState<any[]>([]);
  const [todosPerfis, setTodosPerfis] = useState<any[]>([]);

  const [tagBusca, setTagBusca] = useState('');
  const [jogadorBuscado, setJogadorBuscado] = useState<any>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    carregarDados();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        carregarPerfil(data.user.id);
      }
    });
  }, []);

  async function carregarPerfil(userId: string) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) setPerfil(data);
  }

  async function carregarDados() {
    const [c, e, s, p] = await Promise.all([
      supabase.from('clubes').select('*'),
      supabase.from('eventos').select('*').order('created_at', { ascending: false }),
      supabase.from('solicitacoes').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*'),
    ]);
    if (c.data) setClubes(c.data);
    if (e.data) setEventos(e.data);
    if (s.data) setSolicitacoes(s.data);
    if (p.data) setTodosPerfis(p.data);
  }

  async function sair() {
    await supabase.auth.signOut();
    setUser(null);
    setPerfil(null);
    setAbaAtiva('clubes');
  }

  async function pedirParaEntrar(clubeNome: string) {
    if (!perfil) return setModalAuth(true);
    setCarregando(true);
    const res = await fetch(`/api/brawl?type=players&tag=${perfil.player_tag.replace('#', '')}`);
    const brawlData = await res.json();

    await supabase.from('solicitacoes').insert({
      player_tag: perfil.player_tag,
      player_name: perfil.player_name,
      trofeus: brawlData.trophies || 0,
      clube_desejado: clubeNome,
    });
    alert(`Solicitação enviada para ${clubeNome}!`);
    carregarDados();
    setCarregando(false);
  }

  async function buscarJogador(e: React.FormEvent) {
    e.preventDefault();
    if (!tagBusca) return;
    setCarregando(true);
    setJogadorBuscado(null);
    const res = await fetch(`/api/brawl?type=players&tag=${tagBusca.replace('#', '')}`);
    const data = await res.json();
    if (!data.error) setJogadorBuscado(data);
    else alert('Jogador não encontrado!');
    setCarregando(false);
  }

  const pct = perfil ? Math.min(100, Math.round((perfil.score_atual / (perfil.score_meta || 1)) * 100)) : 0;
  return (
    <div className="min-h-screen bg-[#070312] text-white font-sans">
      <header className="border-b border-purple-500/30 bg-[#0d061f]/90 sticky top-0 z-10 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-black tracking-wider text-purple-400">CLUBE NEW INFINITY ⚡</h1>
          <nav className="flex flex-wrap gap-2 text-sm font-medium">
            {(['clubes', 'eventos', 'score', 'perfil'] as const).map((aba) => (
              <button
                key={aba}
                onClick={() => setAbaAtiva(aba)}
                className={`px-3.5 py-1.5 rounded-lg capitalize cursor-pointer ${
                  abaAtiva === aba ? 'bg-purple-600 text-white font-bold shadow-[0_0_15px_rgba(168,85,247,0.75)]' : 'text-purple-200/70 hover:bg-purple-950/60'
                }`}
              >
                {aba}
              </button>
            ))}
            {perfil?.role === 'admin' && (
              <button onClick={() => setAbaAtiva('admin')} className="px-3.5 py-1.5 rounded-lg font-bold text-fuchsia-400 border border-fuchsia-500/40 cursor-pointer">
                Painel Presidente
              </button>
            )}
          </nav>

          {user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-purple-300 font-bold">{perfil?.player_name}</span>
              <button onClick={sair} className="bg-slate-800 px-3 py-1.5 rounded-lg cursor-pointer">Sair</button>
            </div>
          ) : (
            <button onClick={() => setModalAuth(true)} className="bg-fuchsia-600 px-4 py-1.5 rounded-lg text-sm font-bold cursor-pointer">
              Entrar / Cadastrar
            </button>
          )}
        </div>
      </header>

      {modalAuth && (
        <AuthModal onClose={() => setModalAuth(false)} onSuccess={(u) => { setUser(u); carregarPerfil(u.id); carregarDados(); }} />
      )}

      <main className="max-w-5xl mx-auto px-4 py-8">
        {abaAtiva === 'clubes' && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold">Nossos Clubes</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {clubes.map((c) => (
                <div key={c.id} className="bg-[#100826] border border-purple-500/40 p-5 rounded-xl space-y-3">
                  <div className="flex justify-between">
                    <div><h3 className="text-lg font-bold text-fuchsia-400">{c.nome}</h3><p className="text-xs text-purple-300/60">{c.tag}</p></div>
                    <span className="bg-purple-500/20 text-purple-300 px-3 py-1 rounded-full text-xs font-bold">Mín: 🏆 {c.min_trofeus}</span>
                  </div>
                  <p className="text-sm text-purple-100/80">{c.descricao}</p>
                  <button onClick={() => pedirParaEntrar(c.nome)} className="w-full bg-purple-600 py-2 rounded-lg text-sm font-bold cursor-pointer">+ Pedir para Entrar</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {abaAtiva === 'eventos' && (
          <section className="space-y-4">
            <h2 className="text-2xl font-bold">Eventos & Ganhadores</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {eventos.map((ev) => (
                <div key={ev.id} className="bg-[#100826] border border-purple-500/40 p-5 rounded-xl">
                  <span className="text-xs bg-fuchsia-500/20 text-fuchsia-300 px-2.5 py-1 rounded font-semibold">{ev.status}</span>
                  <h3 className="text-lg font-bold mt-3">{ev.titulo}</h3>
                  <p className="text-sm text-purple-200/70 mt-1">Prêmio: {ev.premio}</p>
                  <p className="text-sm text-fuchsia-400 font-semibold mt-2">🏆 Ganhador: {ev.ganhador}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {abaAtiva === 'score' && (
          <section className="space-y-4">
            <h2 className="text-2xl font-bold">Meu Score no Clube</h2>
            {!perfil ? <p className="text-purple-300/70">Faça login para ver sua porcentagem.</p> : (
              <div className="bg-[#100826] border border-purple-500/40 p-6 rounded-xl max-w-md">
                <p className="text-sm text-purple-200/70">{perfil.player_name} ({perfil.player_tag})</p>
                <div className="flex justify-between items-end mt-3 mb-2">
                  <span className="text-3xl font-extrabold text-fuchsia-400">{pct}%</span>
                  <span className="text-sm text-purple-300/70">{perfil.score_atual} / {perfil.score_meta} pts</span>
                </div>
                <div className="w-full bg-[#070312] h-3.5 rounded-full overflow-hidden p-0.5">
                  <div className="bg-gradient-to-r from-purple-600 to-fuchsia-500 h-full rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            )}
          </section>
        )}

        {abaAtiva === 'perfil' && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold">Consultar Perfil</h2>
            <form onSubmit={buscarJogador} className="flex gap-2 max-w-md">
              <input type="text" placeholder="TAG (ex: #2PP)" value={tagBusca} onChange={(e) => setTagBusca(e.target.value)} className="flex-1 bg-[#100826] border border-purple-500/50 rounded-lg px-4 py-2 uppercase" />
              <button type="submit" disabled={carregando} className="bg-purple-600 px-5 py-2 rounded-lg font-bold cursor-pointer">{carregando ? '...' : 'Buscar'}</button>
            </form>
            {jogadorBuscado && (
              <div className="bg-[#100826] border border-purple-500/50 p-6 rounded-xl max-w-2xl space-y-4">
                <div className="flex justify-between border-b border-purple-500/30 pb-4">
                  <div><h3 className="text-2xl font-extrabold">{jogadorBuscado.name}</h3><p className="text-sm text-purple-300/70">{jogadorBuscado.tag}</p></div>
                  <p className="font-bold text-fuchsia-400">{jogadorBuscado.club?.name || 'Sem clube'}</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-[#070312] p-3 rounded-lg"><p className="text-xs text-purple-300/70">Troféus</p><p className="font-bold text-fuchsia-400">🏆 {jogadorBuscado.trophies}</p></div>
                  <div className="bg-[#070312] p-3 rounded-lg"><p className="text-xs text-purple-300/70">Recorde</p><p className="font-bold">{jogadorBuscado.highestTrophies}</p></div>
                  <div className="bg-[#070312] p-3 rounded-lg"><p className="text-xs text-purple-300/70">3v3</p><p className="font-bold text-violet-400">{jogadorBuscado['3vs3Victories']}</p></div>
                  <div className="bg-[#070312] p-3 rounded-lg"><p className="text-xs text-purple-300/70">Brawlers</p><p className="font-bold text-pink-400">{jogadorBuscado.brawlers?.length}</p></div>
                </div>
              </div>
            )}
          </section>
        )}

        {abaAtiva === 'admin' && perfil?.role === 'admin' && (
          <AdminPanel eventos={eventos} perfis={todosPerfis} solicitacoes={solicitacoes} onUpdate={carregarDados} />
        )}
      </main>
    </div>
  );
}
