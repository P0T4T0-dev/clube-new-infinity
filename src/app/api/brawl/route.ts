import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = searchParams.get('tag');
  const type = searchParams.get('type') || 'players';

  if (!tag) {
    return NextResponse.json({ error: 'Tag nao informada' }, { status: 400 });
  }

  const cleanTag = tag.startsWith('#') ? tag.toUpperCase() : '#' + tag.toUpperCase();
  const url = 'https://api.brawlstars.com/v1/' + type + '/' + encodeURIComponent(cleanTag);

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: 'Bearer ' + process.env.BRAWL_API_TOKEN,
      },
      cache: 'no-store',
    });

    const data = await res.json();
    console.log('STATUS API:', res.status, 'RESPOSTA:', data);

    if (!res.ok) {
      return NextResponse.json({ error: data.message || data.reason || 'Erro na API' }, { status: res.status });
    }

    return NextResponse.json(data);
  } catch (err: any) {
    console.log('ERRO FETCH:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
