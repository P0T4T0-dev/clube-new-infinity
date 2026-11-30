import { NextResponse } from 'next/server';

const RANK_TIERS = [
  { min: 1, max: 3, name: 'Bronze', badge: 58000000 },
  { min: 4, max: 6, name: 'Prata', badge: 58000003 },
  { min: 7, max: 9, name: 'Ouro', badge: 58000006 },
  { min: 10, max: 12, name: 'Diamante', badge: 58000009 },
  { min: 13, max: 15, name: 'Mítico', badge: 58000012 },
  { min: 16, max: 18, name: 'Lendário', badge: 58000015 },
  { min: 19, max: 22, name: 'Mestre', badge: 58000018 },
];

function parseRank(tierId: number, points?: number) {
  if (!tierId && !points) return { label: 'Sem Elo', badgeId: 58000000, points: 0 };
  const t = Math.max(1, Math.min(22, tierId || Math.floor((points || 0) / 500) + 1));
  const tier = RANK_TIERS.find((r) => t >= r.min && t <= r.max) || RANK_TIERS[0];
  const sub = t >= 19 ? '' : [' I', ' II', ' III'][(t - 1) % 3];
  return {
    label: `${tier.name}${sub}`,
    badgeId: tier.badge + ((t - 1) % 3),
    points: points || 0,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get('tag');
  const type = searchParams.get('type') || 'players';

  if (!tag) return NextResponse.json({ error: 'Tag nao informada' }, { status: 400 });
  const cleanTag = tag.replace('#', '').toUpperCase();

  try {
    const base = 'https://' + 'api.' + 'rnt.' + 'dev';
    const path = type === 'clubs' ? '/alliances/get?tag=' : '/profile?tag=';
    const res = await fetch(base + path + cleanTag, { cache: 'no-store' });
    const raw = await res.json();

    if (!res.ok || !raw.result) {
      return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });
    }

    const r = raw.result;
    if (type === 'clubs') {
      const c = r.alliance || r;
      const rawMembers = Array.isArray(c.members) ? c.members : [];
      const president = rawMembers.find((m: any) => m.role === 'president' || m.role === 2);

      const members = rawMembers
        .map((m: any) => {
          const mTag = typeof m.tag === 'string' ? m.tag : m.tag?.tag || m.player_tag || '';
          return {
            tag: mTag,
            name: m.name,
            role: m.role === 'president' || m.role === 2 ? 'Presidente' : m.role === 'vicePresident' || m.role === 4 ? 'Vice-Presidente' : m.role === 'senior' || m.role === 3 ? 'Veterano' : 'Membro',
            trophies: m.trophies || 0,
            iconId: m.profile_avatar || m.icon?.id || 28000000,
          };
        })
        .sort((a: any, b: any) => b.trophies - a.trophies);

      return NextResponse.json({
        tag: typeof c.tag === 'string' ? c.tag : '#' + cleanTag,
        name: c.name || 'Clube ' + cleanTag,
        requiredTrophies: c.required_trophies || 0,
        trophies: c.trophies || 0,
        badgeId: c.badge || c.badge_id || 8000000,
        membersCount: members.length || c.members_count || c.member_count || 0,
        presidentName: president?.name || 'Dona do Clube',
        members,
      });
    }

    const stats = Array.isArray(r.stats) ? r.stats : [];
    const getStat = (id: number) => stats.find((s: any) => s.id === id)?.value || 0;
    const iconId = r.profile_avatar || r.profile_icon || 28000000;

    const soloWins = r.solo_victories ?? getStat(8);
    const duoWins = r.duo_victories ?? getStat(11);
    const rankAtualTier = r.ranked?.current_rank || getStat(23) || getStat(22);
    const rankMaxTier = r.ranked?.highest_rank || getStat(24) || rankAtualTier;
    const rankPoints = r.ranked?.current_points ?? getStat(25);
    const rankMaxPoints = r.ranked?.highest_points ?? getStat(26);

    return NextResponse.json({
      tag: typeof r.tag === 'string' ? r.tag : '#' + cleanTag,
      name: r.name,
      iconId,
      trophies: r.trophies ?? getStat(3),
      highestTrophies: r.highest_trophies ?? getStat(4),
      '3vs3Victories': r.victories_3v3 ?? getStat(1),
      showdownVictories: soloWins + duoWins,
      soloVictories: soloWins,
      duoVictories: duoWins,
      rankAtual: parseRank(rankAtualTier, rankPoints),
      rankMax: parseRank(rankMaxTier, rankMaxPoints),
      club: r.alliance ? { name: r.alliance.name, tag: r.alliance.tag } : null,
      brawlers: r.brawlers || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
