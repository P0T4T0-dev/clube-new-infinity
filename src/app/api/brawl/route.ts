import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get('tag');
  const type = searchParams.get('type') || 'players';

  if (!tag) {
    return NextResponse.json({ error: 'Tag nao informada' }, { status: 400 });
  }

  const cleanTag = tag.replace('#', '').toUpperCase();
  const endpoint = type === 'clubs' ? 'club' : 'profile';
  const url = 'https://rnt.dev' + cleanTag;

  try {
    // Usa a API publica oficial da comunidade (sem bloqueio de IP)
    const targetUrl =
      type === 'clubs'
        ? 'https://rnt.devtag/' + cleanTag
        : 'https://rnt.dev' + cleanTag;

    const res = await fetch(targetUrl, { cache: 'no-store' });
    const raw = await res.json();

    if (!res.ok || !raw.result) {
      return NextResponse.json({ error: 'Nao encontrado' }, { status: 404 });
    }

    const r = raw.result;
    if (type === 'clubs') {
      return NextResponse.json({
        tag: r.tag,
        name: r.name,
        description: r.description || '',
        requiredTrophies: r.required_trophies || 0,
      });
    }

    return NextResponse.json({
      tag: r.tag,
      name: r.name,
      trophies: r.trophies,
      highestTrophies: r.highest_trophies,
      '3vs3Victories': r.victories_3v3 || 0,
      club: r.alliance ? { name: r.alliance.name, tag: r.alliance.tag } : null,
      brawlers: r.brawlers || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
