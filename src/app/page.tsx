'use client';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { AuthModal } from '../components/AuthModal';
import { AdminPanel } from '../components/AdminPanel';

export default function Home() {
  const [abaAtiva, setAbaAtiva] = useState<'clubes' | 'eventos' | 'score' | 'perfil' | 'admin'>('clubes');
  const [user, setUser] = useState<any>(null);
  const [perfil, setPerfil] = useState<any>(null);
  const [iconId, setIconId] = useState<number>(28000000);
  const [modalAuth, setModalAuth] = useState(false);

  const [clubes, setClubes] = useState<any[]>([]);
  const [clubesLive, setClubesLive] = useState<Record<string, any>>({});
  const [samBase, setSamBase] = useState<Record<string, any>>({});
  const [diasCiclo, setDiasCiclo] = useState<number>(0);
  const [clubeMembrosAberto, setClubeMembrosAberto] = useState<any>(null);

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
    if (data) {
      setPerfil(data);
      const res = await fetch(`/api/brawl?type=players&tag=${data.player_tag.replace('#', '')}`);
      const bData = await res.json();
      if (bData.iconId) setIconId(bData.iconId);
    }
  }

  async function carregarDados() {
    const [c, e, s, p, sam] = await Promise.all([
      supabase.from('clubes').select('*'),
      supabase.from('eventos').select('*').order('created_at', { ascending: false }),
      supabase.from('solicitacoes').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*'),
      supabase.from('sam_membros').select('*'),
    ]);

    const mapaSam: Record<string, any> = {};
    let passou30Dias = false;

    if (sam.data && sam.data.length > 0) {
      const inicioMs = new Date(sam.data[0].ciclo_inicio).getTime();
      const diffDias = Math.floor((Date.now() - inicioMs) / (1000 * 60 * 60 * 24));
      setDiasCiclo(diffDias);
      if (diffDias >= 30) passou30Dias = true;

      for (const row of sam.data) {
        mapaSam[row.player_tag] = row;
      }
      setSamBase(mapaSam);
    }

    if (c.data) {
      setClubes(c.data);
      c.data.forEach(async (clube: any) => {
        const res = await fetch(`/api/brawl?type=clubs&tag=${clube.tag.replace('#', '')}`);
        const live = await res.json();
        if (!live.error) {
          setClubesLive((prev) => ({ ...prev, [clube.tag]: live }));

          if (Array.isArray(live.members) && live.members.length > 0) {
            const novosOuReset: any[] = [];
            const agora = new Date().toISOString();

            for (const m of live.members) {
              const mKey = m.tag || `${clube.tag}_${m.name}`;
              if (passou30Dias || !mapaSam[mKey]) {
                novosOuReset.push({
                  player_tag: mKey,
                  player_name: m.name,
                  clube_tag: clube.tag,
                  trofeus_inicio: m.trophies || 0,
                  ciclo_inicio: agora,
                });
              }
            }

            if (novosOuReset.length > 0) {
              await supabase.from('sam_membros').upsert(novosOuReset);
              setSamBase((prev) => {
                const copia = { ...prev };
                for (const item of novosOuReset) copia[item.player_tag] = item;
                return copia;
              });
              if (passou30Dias) setDiasCiclo(0);
            }
          }
        }
      });
    }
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
    const meuWhatsapp = '5511927684421'; // <-- TROQUE PELO SEU NUMERO (55 + DDD + NUMERO)
    const nick = perfil ? ` Meu nick é ${perfil.player_name} (${perfil.player_tag}).` : '';
    const texto = `Olá, eu gostaria de fazer parte do clube ${clubeNome}!${nick}`;
    const urlWa = 'https://wa.me/' + meuWhatsapp + '?text=' + encodeURIComponent(texto);

    if (perfil) {
      await supabase.from('solicitacoes').insert({
        player_tag: perfil.player_tag,
        player_name: perfil.player_name,
        trofeus: 0,
        clube_desejado: clubeNome,
      });
    }

    window.open(urlWa, '_blank');
  }


  async function buscarJogadorDireto(tag: string) {
    setAbaAtiva('perfil');
    setTagBusca(tag);
    setCarregando(true);
    setJogadorBuscado(null);
    const res = await fetch(`/api/brawl?type=players&tag=${tag.replace('#', '')}`);
    const data = await res.json();
    if (!data.error) setJogadorBuscado(data);
    else alert('Jogador não encontrado!');
    setCarregando(false);
  }

  async function buscarJogador(e: React.FormEvent) {
    e.preventDefault();
    if (!tagBusca) return;
    buscarJogadorDireto(tagBusca);
  }

  const cdnBase = 'https://cdn.brawlify.com';
    return (
    <div className="min-h-screen bg-[#070312] text-white font-sans pb-10">
      <header className="border-b border-purple-500/30 bg-[#0d061f]/95 sticky top-0 z-20 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3.5 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between">
            <h1 className="text-base sm:text-xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-fuchsia-400">
              NEW INFINITY ⚡
            </h1>

            {user ? (
              <div className="flex sm:hidden items-center gap-2 text-xs bg-[#140a2e] border border-purple-500/40 px-2 py-1 rounded-lg">
                <img src={`${cdnBase}/profile-icons/regular/${iconId}.png`} alt="Avatar" className="w-6 h-6 rounded-md border border-purple-400/60" />
                <span className="text-purple-100 font-bold max-w-[90px] truncate">{perfil?.player_name}</span>
                <button onClick={sair} className="bg-purple-950 text-purple-300 px-2 py-0.5 rounded text-[11px] cursor-pointer">Sair</button>
              </div>
            ) : (
              <button onClick={() => setModalAuth(true)} className="sm:hidden bg-fuchsia-600 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer">
                Entrar
              </button>
            )}
          </div>

          <nav className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs sm:text-sm font-medium no-scrollbar">
            {(['clubes', 'eventos', 'score', 'perfil'] as const).map((aba) => (
              <button
                key={aba}
                onClick={() => setAbaAtiva(aba)}
                className={`px-3 py-1.5 rounded-lg capitalize cursor-pointer transition shrink-0 ${
                  abaAtiva === aba ? 'bg-purple-600 text-white font-bold shadow-[0_0_12px_rgba(168,85,247,0.75)]' : 'text-purple-200/70 hover:bg-purple-950/60'
                }`}
              >
                {aba}
              </button>
            ))}
            {perfil?.role === 'admin' && (
              <button
                onClick={() => setAbaAtiva('admin')}
                className={`px-3 py-1.5 rounded-lg font-bold border border-fuchsia-500/40 cursor-pointer shrink-0 ${
                  abaAtiva === 'admin' ? 'bg-fuchsia-600 text-white' : 'text-fuchsia-400'
                }`}
              >
                Presidente
              </button>
            )}
          </nav>

          {user ? (
            <div className="hidden sm:flex items-center gap-3 text-sm bg-[#140a2e] border border-purple-500/40 px-3 py-1.5 rounded-xl">
              <img src={`${cdnBase}/profile-icons/regular/${iconId}.png`} alt="Avatar" className="w-7 h-7 rounded-lg border border-purple-400/60" />
              <span className="text-purple-100 font-bold">{perfil?.player_name}</span>
              <button onClick={sair} className="bg-purple-950 hover:bg-purple-900 text-purple-300 px-2.5 py-1 rounded-lg text-xs cursor-pointer">Sair</button>
            </div>
          ) : (
            <button onClick={() => setModalAuth(true)} className="hidden sm:block bg-fuchsia-600 px-4 py-1.5 rounded-lg text-sm font-bold cursor-pointer">
              Entrar / Cadastrar
            </button>
          )}
        </div>
      </header>

      {modalAuth && (
        <AuthModal onClose={() => setModalAuth(false)} onSuccess={(u) => { setUser(u); carregarPerfil(u.id); carregarDados(); }} />
      )}

      {clubeMembrosAberto && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-[#100826] border border-purple-500/50 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col">
            <div className="p-4 sm:p-5 border-b border-purple-500/30 flex justify-between items-center gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-white">{clubeMembrosAberto.name}</h3>
                <p className="text-[11px] sm:text-xs text-purple-300/70">{clubeMembrosAberto.members?.length || 0}/30 Membros</p>
              </div>
              <button onClick={() => setClubeMembrosAberto(null)} className="bg-purple-950 hover:bg-purple-900 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer shrink-0">Fechar ✕</button>
            </div>
            <div className="p-3 sm:p-4 overflow-y-auto space-y-2">
              {(clubeMembrosAberto.members || []).map((m: any, idx: number) => (
                <div key={m.tag || idx} className="flex items-center justify-between gap-2 bg-[#070312] border border-purple-500/20 hover:border-purple-500/60 p-2.5 sm:p-3 rounded-xl">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <span className="text-[11px] font-mono text-purple-400 w-5 shrink-0">#{idx + 1}</span>
                    <img src={`${cdnBase}/profile-icons/regular/${m.iconId}.png`} alt="Avatar" className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-purple-500/40 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">{m.name}</p>
                      <p className="text-[10px] sm:text-[11px] text-fuchsia-400">{m.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] sm:text-xs font-bold text-amber-400">🏆 {m.trophies.toLocaleString('pt-BR')}</span>
                    {m.tag && (
                      <button
                        onClick={() => { setClubeMembrosAberto(null); buscarJogadorDireto(m.tag); }}
                        className="bg-purple-600 hover:bg-purple-500 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold cursor-pointer"
                      >
                        Perfil
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <main className="max-w-5xl mx-auto px-3 sm:px-4 py-5 sm:py-8">
        {abaAtiva === 'clubes' && (
          <section className="space-y-4 sm:space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold">Nossos Clubes</h2>
              <p className="text-xs sm:text-sm text-purple-300/60">Escolha uma divisão da família New Infinity e envie sua solicitação.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
              {clubes.map((c) => {
                const live = clubesLive[c.tag] || {};
                const lotado = (live.membersCount || 0) >= 30;
                return (
                  <div key={c.id} className="bg-gradient-to-b from-[#13092b] to-[#0c051c] border border-purple-500/40 hover:border-fuchsia-400/70 p-4 sm:p-6 rounded-2xl shadow-[0_0_25px_rgba(168,85,247,0.12)] transition flex flex-col justify-between space-y-4">
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                          <img src={`${cdnBase}/club-badges/regular/${live.badgeId || 8000000}.png`} alt="Escudo" className="w-10 h-10 sm:w-12 sm:h-12 object-contain shrink-0" />
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-extrabold text-white tracking-wide truncate">{live.name || c.nome}</h3>
                            <span className="text-[11px] font-mono text-purple-300/60 bg-purple-950/60 px-2 py-0.5 rounded">{c.tag}</span>
                          </div>
                        </div>
                        <div className="text-right bg-[#070312] border border-purple-500/30 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl shrink-0">
                          <p className="text-[9px] sm:text-[10px] uppercase text-purple-300/60">Troféus</p>
                          <p className="text-xs sm:text-sm font-extrabold text-amber-400">🏆 {(live.trophies || 0).toLocaleString('pt-BR')}</p>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-purple-100/85 leading-relaxed bg-[#070312]/60 p-3 rounded-xl border border-purple-500/20">
                        {c.descricao || 'Clube oficial da família New Infinity.'}
                      </p>

                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-[11px] sm:text-xs">
                        <div className="bg-[#070312] p-2 sm:p-2.5 rounded-xl border border-purple-500/20">
                          <p className="text-purple-300/60">Membros</p>
                          <p className="font-bold text-white mt-0.5">{live.membersCount || '?'}/30</p>
                        </div>
                        <div className="bg-[#070312] p-2 sm:p-2.5 rounded-xl border border-purple-500/20">
                          <p className="text-purple-300/60">Requisito</p>
                          <p className="font-bold text-fuchsia-400 mt-0.5">🏆 {c.min_trofeus.toLocaleString('pt-BR')}</p>
                        </div>
                        <div className="bg-[#070312] p-2 sm:p-2.5 rounded-xl border border-purple-500/20">
                          <p className="text-purple-300/60">Presidente</p>
                          <p className="font-bold text-purple-200 mt-0.5 truncate">{live.presidentName || 'Líder'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setClubeMembrosAberto({ name: live.name || c.nome, members: live.members || [] })}
                        className="bg-[#1b0e3d] hover:bg-[#251352] border border-purple-500/50 text-purple-200 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition"
                      >
                        👥 Ver Membros
                      </button>

                      <button
                        disabled={lotado}
                        onClick={() => !lotado && pedirParaEntrar(live.name || c.nome)}
                        className={`py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                          lotado
                            ? 'bg-slate-800/80 text-slate-400 border border-slate-700 cursor-not-allowed'
                            : 'bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.45)]'
                        }`}
                      >
                        {lotado ? 'Lotado (30/30)' : '+ Pedir Entrada'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {abaAtiva === 'eventos' && (
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold">Eventos & Ganhadores</h2>
            <div className="grid md:grid-cols-2 gap-3 sm:gap-4">
              {eventos.map((ev) => (
                <div key={ev.id} className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-xl">
                  <span className="text-[11px] bg-fuchsia-500/20 text-fuchsia-300 px-2.5 py-1 rounded font-semibold">{ev.status}</span>
                  <h3 className="text-base sm:text-lg font-bold mt-2.5">{ev.titulo}</h3>
                  <p className="text-xs sm:text-sm text-purple-200/70 mt-1">Prêmio: {ev.premio}</p>
                  <p className="text-xs sm:text-sm text-fuchsia-400 font-semibold mt-2">🏆 Ganhador: {ev.ganhador}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        {abaAtiva === 'score' && (() => {
          const getNivelSAM = (p: number) => {
            if (p >= 14) return { icon: '💠', nome: 'Pro Master', status: 'Atividade Extrema', cor: 'text-cyan-300' };
            if (p >= 11) return { icon: '⚜️', nome: 'Pro Elite', status: 'Atividade Extrema', cor: 'text-fuchsia-400' };
            if (p >= 9) return { icon: '👑', nome: 'Elite', status: 'Comprometedor', cor: 'text-amber-300' };
            if (p >= 7) return { icon: '🔴', nome: 'Mestre', status: 'Alta Atividade', cor: 'text-red-400' };
            if (p >= 5) return { icon: '🟢', nome: 'Dima', status: 'Atividade Mediana', cor: 'text-emerald-400' };
            if (p >= 3) return { icon: '🟡', nome: 'Ouro', status: 'Atividade Moderada', cor: 'text-yellow-400' };
            return { icon: '🟤', nome: 'Bronze', status: 'Risco Ban', cor: 'text-amber-500' };
          };

          return (
            <section className="space-y-5">
              <div className="flex flex-wrap justify-between items-end gap-2">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold">Score de Atividade Mensal (SAM)</h2>
                  <p className="text-xs sm:text-sm text-purple-300/70 mt-1">
                    ♾️ Comunidade New | Infinity 🎩 — Evolução mensal automática de todos os membros (reinicia a cada 30 dias).
                  </p>
                </div>
                <span className="bg-purple-950 border border-purple-500/40 text-purple-200 px-3 py-1 rounded-lg text-xs font-bold">
                  ⏳ Ciclo: Dia {diasCiclo} de 30
                </span>
              </div>

                            <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
                {clubes.map((c) => {
                  const live = clubesLive[c.tag] || {};
                  const membrosLista = (live.members || [])
                    .map((m: any) => {
                      const mKey = m.tag || `${c.tag}_${m.name}`;
                      const inicio = samBase[mKey]?.trofeus_inicio ?? m.trophies;
                      const atual = m.trophies || 0;
                      const ganho = Math.max(0, atual - inicio);
                      const pct = ganho <= 2000
                        ? Number((ganho / 500).toFixed(2))
                        : Number((4 + ((ganho - 2000) / 800)).toFixed(2));
                      return { ...m, inicio, atual, ganho, pct, nivel: getNivelSAM(pct) };
                    })
                    .sort((a: any, b: any) => b.pct - a.pct || b.ganho - a.ganho);

                  return (

                    <div key={c.id} className="bg-gradient-to-b from-[#13092b] to-[#0c051c] border border-purple-500/40 p-4 sm:p-5 rounded-2xl space-y-4">
                      <div className="flex items-center justify-between border-b border-purple-500/30 pb-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img src={`${cdnBase}/club-badges/regular/${live.badgeId || 8000000}.png`} alt="Escudo" className="w-9 h-9 object-contain shrink-0" />
                          <div className="min-w-0">
                            <h3 className="text-base font-extrabold text-white truncate">{live.name || c.nome}</h3>
                            <p className="text-[11px] text-purple-300/60">{membrosLista.length} membros monitorados</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-purple-300/60 bg-purple-950/60 px-2 py-0.5 rounded">{c.tag}</span>
                      </div>

                      <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                        {membrosLista.length === 0 ? (
                          <p className="text-xs text-purple-300/60 py-4 text-center">Carregando membros...</p>
                        ) : (
                          membrosLista.map((m: any, idx: number) => (
                            <div key={m.tag || idx} className="flex items-center justify-between gap-2 bg-[#070312] border border-purple-500/20 p-2.5 rounded-xl">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[11px] font-mono text-purple-400 w-5 shrink-0">#{idx + 1}</span>
                                <img src={`${cdnBase}/profile-icons/regular/${m.iconId}.png`} alt="Avatar" className="w-8 h-8 rounded-lg border border-purple-500/30 shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-bold text-white truncate">{m.name}</p>
                                  <p className="text-[10px] text-purple-300/60">
                                    Início: {m.inicio.toLocaleString('pt-BR')} • {m.ganho >= 0 ? `+${m.ganho.toLocaleString('pt-BR')}` : m.ganho.toLocaleString('pt-BR')}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <p className="text-xs sm:text-sm font-black text-fuchsia-400">{m.pct}%</p>
                                <p className={`text-[10px] font-bold ${m.nivel.cor}`}>
                                  {m.nivel.icon} {m.nivel.nome}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="bg-[#100826] border border-purple-500/40 p-4 sm:p-5 rounded-2xl space-y-3">
                <h3 className="text-sm sm:text-base font-bold text-fuchsia-400">Tabela Oficial de Níveis SAM</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between"><span>🟤 <b>Bronze</b> (0–2%)</span><span className="text-red-400">Baixa Ativ.</span></div>
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between"><span>🟡 <b>Ouro</b> (3–4%)</span><span className="text-yellow-300">Moderada</span></div>
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between"><span>🟢 <b>Dima</b> (5–6%)</span><span className="text-emerald-400">Mediana</span></div>
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between"><span>🔴 <b>Mestre</b> (7–8%)</span><span className="text-red-400">Alta Ativ.</span></div>
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between"><span>👑 <b>Elite</b> (9–10%)</span><span className="text-amber-300">Compromet.</span></div>
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between"><span>⚜️ <b>Pro Elite</b> (11–13%)</span><span className="text-fuchsia-400">Extrema</span></div>
                  <div className="bg-[#070312] p-2.5 rounded-lg flex justify-between sm:col-span-2"><span>💠 <b>Pro Master</b> (14%+)</span><span className="text-cyan-300">Atividade Extrema</span></div>
                </div>
              </div>
            </section>
          );
        })()}

        {abaAtiva === 'perfil' && (
          <section className="space-y-5">
            <h2 className="text-xl sm:text-2xl font-bold">Consultar Perfil</h2>
            <form onSubmit={buscarJogador} className="flex gap-2 max-w-md">
              <input type="text" placeholder="TAG (ex: #2PP)" value={tagBusca} onChange={(e) => setTagBusca(e.target.value)} className="flex-1 bg-[#100826] border border-purple-500/50 rounded-lg px-3.5 py-2 text-sm uppercase" />
              <button type="submit" disabled={carregando} className="bg-purple-600 px-4 sm:px-5 py-2 rounded-lg text-sm font-bold cursor-pointer">{carregando ? '...' : 'Buscar'}</button>
            </form>
            {jogadorBuscado && (
              <div className="bg-[#100826] border border-purple-500/50 p-4 sm:p-6 rounded-2xl max-w-2xl space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b border-purple-500/30 pb-4">
                  <div className="flex items-center gap-3">
                    <img src={`${cdnBase}/profile-icons/regular/${jogadorBuscado.iconId}.png`} alt="Ícone" className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl border border-purple-400" />
                    <div>
                      <h3 className="text-lg sm:text-2xl font-extrabold">{jogadorBuscado.name}</h3>
                      <p className="text-xs sm:text-sm text-purple-300/70">{jogadorBuscado.tag}</p>
                    </div>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-fuchsia-400 bg-purple-950/60 px-3 py-1 rounded-lg">{jogadorBuscado.club?.name || 'Sem clube'}</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 text-center">
                  <div className="bg-[#070312] p-3 rounded-xl border border-purple-500/20">
                    <p className="text-[11px] text-purple-300/70">Troféus Atuais</p>
                    <p className="text-sm sm:text-base font-bold text-amber-400 mt-0.5">🏆 {jogadorBuscado.trophies?.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-[#070312] p-3 rounded-xl border border-purple-500/20">
                    <p className="text-[11px] text-purple-300/70">Recorde Troféus</p>
                    <p className="text-sm sm:text-base font-bold mt-0.5">{jogadorBuscado.highestTrophies?.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-[#070312] p-3 rounded-xl border border-purple-500/20">
                    <p className="text-[11px] text-purple-300/70">Vitórias 3v3</p>
                    <p className="text-sm sm:text-base font-bold text-violet-400 mt-0.5">{jogadorBuscado['3vs3Victories']?.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-[#070312] p-3 rounded-xl border border-purple-500/20">
                    <p className="text-[11px] text-purple-300/70">Vitórias Combate</p>
                    <p className="text-sm sm:text-base font-bold text-emerald-400 mt-0.5">💀 {jogadorBuscado.showdownVictories?.toLocaleString('pt-BR')}</p>
                    <p className="text-[10px] text-purple-300/50">Solo {jogadorBuscado.soloVictories} • Duo {jogadorBuscado.duoVictories}</p>
                  </div>
                  <div className="bg-[#070312] p-3 rounded-xl border border-purple-500/20 flex flex-col items-center justify-center">
                    <p className="text-[11px] text-purple-300/70">Rank Atual</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <img src={`${cdnBase}/ranked/tiered/${jogadorBuscado.rankAtual?.badgeId || 58000000}.png`} alt="Elo" className="w-6 h-6 object-contain" />
                      <p className="text-xs sm:text-sm font-extrabold text-fuchsia-400">{jogadorBuscado.rankAtual?.label}</p>
                    </div>
                  </div>
                  <div className="bg-[#070312] p-3 rounded-xl border border-purple-500/20 flex flex-col items-center justify-center">
                    <p className="text-[11px] text-purple-300/70">Rank Máximo</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <img src={`${cdnBase}/ranked/tiered/${jogadorBuscado.rankMax?.badgeId || 58000000}.png`} alt="Elo Máximo" className="w-6 h-6 object-contain" />
                      <p className="text-xs sm:text-sm font-extrabold text-amber-300">{jogadorBuscado.rankMax?.label}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {abaAtiva === 'admin' && perfil?.role === 'admin' && (
          <AdminPanel clubes={clubes} eventos={eventos} perfis={todosPerfis} solicitacoes={solicitacoes} onUpdate={carregarDados} />
        )}
      </main>
    </div>
  );
}
