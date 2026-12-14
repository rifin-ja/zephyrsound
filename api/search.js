const KEY = process.env.YOUTUBE_API_KEY;
const BAD = /cover|karaoke|lirik|lyrics?|reaction|instrumental|tutorial|8d|slowed|sped up/i;

module.exports = async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: { message: 'Kata kunci kosong.' } });
  if (!KEY) return res.status(500).json({ error: { message: 'YOUTUBE_API_KEY belum diatur di Vercel.' } });

  const base = 'https://www.googleapis.com/youtube/v3/search?';
  const sp = o => new URLSearchParams({ part: 'snippet', q, key: KEY, order: 'relevance', ...o });

  try {
    const [rv, rp] = await Promise.all([
      fetch(base + sp({ type: 'video', videoCategoryId: '10', maxResults: '25' })),
      fetch(base + sp({ type: 'playlist', maxResults: '9' }))
    ]);
    const jv = await rv.json();
    const jp = await rp.json();
    if (!rv.ok) return res.status(rv.status).json(jv);

    const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const seen = new Set();
    const items = (jv.items || [])
      .map((it, idx) => {
        const t = it.snippet.title, c = it.snippet.channelTitle;
        const tl = t.toLowerCase(), cl = c.toLowerCase();
        let s = 0;
        if (/ - topic$/i.test(c)) s += 5;                       // official artist "Topic" channel
        if (/official/.test(tl)) s += 3;
        if (words.some(w => cl.includes(w))) s += 2;            // channel matches the artist
        if (words.some(w => tl.includes(w))) s += 1;
        if (BAD.test(t)) s -= 3;                                // covers, karaoke, lyric clips, etc.
        return { id: it.id.videoId, title: t, artist: c.replace(/ - Topic$/i, ''),
          thumb: (it.snippet.thumbnails.medium || it.snippet.thumbnails.default || {}).url || '', s, idx };
      })
      .filter(x => x.id && !seen.has(x.id) && seen.add(x.id))
      .sort((a, b) => b.s - a.s || a.idx - b.idx)
      .map(({ s, idx, ...v }) => v);

    const playlists = rp.ok ? (jp.items || []).filter(it => it.id && it.id.playlistId).map(it => ({
      pid: it.id.playlistId, title: it.snippet.title, artist: it.snippet.channelTitle,
      thumb: (it.snippet.thumbnails.medium || it.snippet.thumbnails.default || {}).url || ''
    })) : [];

    res.status(200).json({ items, playlists });
  } catch (e) {
    res.status(500).json({ error: { message: 'Gagal menghubungi YouTube: ' + e.message } });
  }
};
