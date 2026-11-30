type VercelRequest = {
  method?: string;
  query: Record<string, string | string[] | undefined>;
};

type VercelResponse = {
  status: (code: number) => VercelResponse;
  json: (body: { error: string }) => void;
  setHeader: (name: string, value: string) => void;
  send: (body: Uint8Array) => void;
};

const ALLOWED_LANGS = new Set(['en', 'hi', 'te']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const rawLang = typeof req.query.lang === 'string' ? req.query.lang.trim().toLowerCase() : '';
  const lang = rawLang.split('-')[0];
  const text = typeof req.query.text === 'string' ? req.query.text.trim() : '';

  if (!ALLOWED_LANGS.has(lang) || !text || text.length > 400) {
    res.status(400).json({ error: 'Invalid language or text parameter' });
    return;
  }

  try {
    const upstreamUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
    const upstream = await fetch(upstreamUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });

    if (!upstream.ok) {
      res.status(502).json({ error: 'TTS upstream unavailable' });
      return;
    }

    const audioBuffer = new Uint8Array(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(audioBuffer);
  } catch {
    res.status(502).json({ error: 'Failed to synthesize audio' });
  }
}
