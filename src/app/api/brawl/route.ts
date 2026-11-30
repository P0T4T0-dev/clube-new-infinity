import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get('tag');
  const type = searchParams.get('type') || 'players';

  if (!tag) {
    return NextResponse.json({ error: 'Tag nao informada' }, { status: 400 });
  }

  const cleanTag = tag.replace('#', '').toUpperCase();

  try {
    const base = 'https://' + 'api.' + 'rnt.' + 'dev';
    const path = type === 'clubs' ? '/alliances/get?tag=' : '/profile?tag=';
    const targetUrl = base + path + cleanTag;

    const res = await fetch(targetUrl, { cache: 'no-store' });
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

    return NextResponse.json({
      tag: typeof r.tag === 'string' ? r.tag : '#' + cleanTag,
      name: r.name,
      iconId,
      trophies: r.trophies ?? getStat(3),
      highestTrophies: r.highest_trophies ?? getStat(4),
      '3vs3Victories': r.victories_3v3 ?? getStat(1),
      club: r.alliance ? { name: r.alliance.name, tag: r.alliance.tag } : null,
      brawlers: r.brawlers || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
