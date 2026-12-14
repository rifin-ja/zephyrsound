module.exports = async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: { message: 'Kata kunci kosong.' } });

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) return res.status(500).json({ error: { message: 'YOUTUBE_API_KEY belum diatur di Vercel.' } });

  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoCategoryId: '10', maxResults: '20', q, key
  });
  const r = await fetch('https://www.googleapis.com/youtube/v3/search?' + params);
  const j = await r.json();
  res.status(r.status).json(j);
};
