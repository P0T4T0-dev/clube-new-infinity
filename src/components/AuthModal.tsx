'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export function AuthModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (user: any) => void }) {
  const [modoCadastro, setModoCadastro] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [playerTag, setPlayerTag] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    if (modoCadastro) {
      const res = await fetch(`/api/brawl?type=players&tag=${playerTag.replace('#', '')}`);
      const brawlData = await res.json();
      if (brawlData.error) {
        setLoading(false);
        return alert('Player TAG inválida! Confira no jogo.');
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            player_tag: brawlData.tag,
            player_name: brawlData.name,
          },
        },
      });

      if (error) {
        setLoading(false);
        return alert(error.message);
      }

      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          email,
          player_tag: brawlData.tag,
          player_name: brawlData.name,
          role: 'membro',
          score_meta: brawlData.trophies || 1000,
          score_atual: brawlData.trophies || 1000,
        });
        onSuccess(data.user);
        onClose();
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setLoading(false);
        return alert('E-mail ou senha incorretos!');
      }
      if (data.user) {
        onSuccess(data.user);
        onClose();
      }
    }
    setLoading(false);
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#100826] border border-purple-500/50 rounded-2xl p-6 max-w-sm w-full space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-white">{modoCadastro ? 'Criar Conta' : 'Entrar'}</h3>
          <button onClick={onClose} className="text-purple-300/70 hover:text-white cursor-pointer">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {modoCadastro && (
            <input type="text" required placeholder="Sua TAG do Brawl (ex: #2PP)" value={playerTag} onChange={(e) => setPlayerTag(e.target.value)} className="w-full bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm uppercase" />
          )}
          <input type="email" required placeholder="Seu E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm" />
          <input type="password" required minLength={6} placeholder="Senha (mín. 6 caracteres)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-sm" />

          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-purple-600 to-fuchsia-600 py-2.5 rounded-lg font-bold text-sm cursor-pointer">
            {loading ? 'Verificando...' : modoCadastro ? 'Cadastrar' : 'Entrar'}
          </button>
        </form>

        <button onClick={() => setModoCadastro(!modoCadastro)} className="w-full text-center text-xs text-fuchsia-400 hover:underline cursor-pointer">
          {modoCadastro ? 'Já tem conta? Entrar' : 'Não tem conta? Cadastre-se com sua TAG'}
        </button>
      </div>
    </div>
  );
}
