const KEY = process.env.YOUTUBE_API_KEY;

module.exports = async (req, res) => {
  const id = String(req.query.id || '').trim();
  if (!id) return res.status(400).json({ error: { message: 'ID playlist kosong.' } });
  if (!KEY) return res.status(500).json({ error: { message: 'YOUTUBE_API_KEY belum diatur di Vercel.' } });

  try {
    const p = new URLSearchParams({ part: 'snippet', playlistId: id, maxResults: '50', key: KEY });
    const r = await fetch('https://www.googleapis.com/youtube/v3/playlistItems?' + p);
    const j = await r.json();
    if (!r.ok) return res.status(r.status).json(j);
    const items = (j.items || [])
      .filter(it => it.snippet && it.snippet.resourceId && it.snippet.title !== 'Deleted video' && it.snippet.title !== 'Private video')
      .map(it => ({
        id: it.snippet.resourceId.videoId,
        title: it.snippet.title,
        artist: (it.snippet.videoOwnerChannelTitle || it.snippet.channelTitle || '').replace(/ - Topic$/i, ''),
        thumb: ((it.snippet.thumbnails && (it.snippet.thumbnails.medium || it.snippet.thumbnails.default)) || {}).url || ''
      }));
    res.status(200).json({ items });
  } catch (e) {
    res.status(500).json({ error: { message: 'Gagal membuka playlist: ' + e.message } });
  }
};
