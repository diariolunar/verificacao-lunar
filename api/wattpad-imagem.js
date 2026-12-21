const WATTPAD = new Set(['wattpad.com', 'www.wattpad.com', 'm.wattpad.com']);
function alvo(url, tipo) {
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.protocol !== 'https:' || !WATTPAD.has(parsed.hostname)) return null;
  if (tipo === 'obra') {
    const id = parsed.pathname.match(/^\/story\/(\d+)(?:[-/]|$)/)?.[1];
    return id ? `https://www.wattpad.com/api/v3/stories/${id}` : null;
  }
  const user = parsed.pathname.match(/^\/user\/([a-z0-9_.-]+)\/?$/i)?.[1];
  return user ? `https://www.wattpad.com/api/v3/users/${encodeURIComponent(user)}` : null;
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).end();
  const tipo = req.query?.tipo;
  const url = req.query?.url;
  if (!['obra', 'perfil'].includes(tipo) || typeof url !== 'string' || url.length > 2000) {
    return res.status(400).json({ imagem: null });
  }
  const api = alvo(url, tipo);
  if (!api) return res.status(400).json({ imagem: null });
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    let response;
    try {
      response = await fetch(api, { signal: controller.signal, headers: { Accept: 'application/json' } });
    } finally { clearTimeout(timer); }
    if (!response.ok) throw new Error('Wattpad indisponível');
    const data = await response.json();
    const imagem = tipo === 'obra' ? data.cover : data.avatar;
    const parsed = new URL(imagem);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'img.wattpad.com') throw new Error('Imagem inválida');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return res.status(200).json({ imagem });
  } catch {
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).json({ imagem: null });
  }
};
