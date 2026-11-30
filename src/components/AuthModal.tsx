'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export function AuthModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (user: any) => void }) {
  const [modoCadastro, setModoCadastro] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [playerTag, setPlayerTag] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    try {
      if (modoCadastro) {
        const res = await fetch(`/api/brawl?type=players&tag=${playerTag.replace('#', '')}`);
        const brawlData = await res.json();
        if (brawlData.error) return alert('Player TAG inválida no Brawl Stars!');

        const { data, error } = await supabase.auth.signUp({ email, password: senha });
        if (error) throw error;

        if (data.user) {
          await supabase.from('profiles').insert({
            id: data.user.id,
            email,
            player_tag: brawlData.tag,
            player_name: brawlData.name,
            role: 'membro',
          });
          onSuccess(data.user);
          onClose();
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        if (data.user) {
          onSuccess(data.user);
          onClose();
        }
      }
    } catch (err: any) {
      alert(err.message || 'Erro na autenticação');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
      <form onSubmit={handleAuth} className="bg-[#100826] border border-purple-500/50 p-6 rounded-2xl max-w-sm w-full space-y-4">
        <h3 className="text-xl font-bold text-purple-300">{modoCadastro ? 'Criar Conta' : 'Entrar'}</h3>
        {modoCadastro && (
          <input type="text" required placeholder="Sua TAG (ex: #2PP)" value={playerTag} onChange={(e) => setPlayerTag(e.target.value)} className="w-full bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 uppercase text-white" />
        )}
        <input type="email" required placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-white" />
        <input type="password" required placeholder="Senha (mín. 6 caracteres)" value={senha} onChange={(e) => setSenha(e.target.value)} className="w-full bg-[#070312] border border-purple-500/40 rounded-lg px-3 py-2 text-white" />
        <button type="submit" disabled={carregando} className="w-full bg-purple-600 py-2 rounded-lg font-bold cursor-pointer">
          {carregando ? 'Carregando...' : modoCadastro ? 'Cadastrar' : 'Entrar'}
        </button>
        <div className="flex justify-between text-xs text-purple-300 pt-2">
          <button type="button" onClick={() => setModoCadastro(!modoCadastro)} className="underline cursor-pointer">
            {modoCadastro ? 'Já tenho conta' : 'Criar conta'}
          </button>
          <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer">Fechar</button>
        </div>
      </form>
    </div>
  );
}
