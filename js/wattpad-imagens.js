const cache = new Map();

function perfilDoMembro(membro) {
  if (membro?.perfilWattpad) return membro.perfilWattpad;
  const user = String(membro?.user || "").replace(/^@/, "").trim();
  return /^[a-z0-9_.-]+$/i.test(user) ? `https://www.wattpad.com/user/${user}` : "";
}

export function carregarImagensWattpad(root = document) {
  const imagens = [...root.querySelectorAll("img[data-wattpad-tipo][data-wattpad-url]")];
  for (const imagem of imagens) {
    const tipo = imagem.dataset.wattpadTipo;
    const url = imagem.dataset.wattpadUrl;
    const key = `${tipo}:${url}`;
    if (!url) continue;
    imagem.hidden = false;
    imagem.addEventListener("error", () => {
      imagem.hidden = true;
    }, { once: true });
    const carregar = async () => {
      if (!cache.has(key)) {
        cache.set(key, fetch(`/api/wattpad-imagem?tipo=${encodeURIComponent(tipo)}&url=${encodeURIComponent(url)}`)
          .then(res => res.ok ? res.json() : { imagem: null })
          .then(data => data.imagem)
          .catch(() => null));
      }
      const src = await cache.get(key);
      if (src && imagem.isConnected) {
        imagem.addEventListener("load", () => imagem.classList.add("loaded"), { once: true });
        imagem.src = src;
      } else imagem.hidden = true;
    };
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        carregar();
      }, { rootMargin: "300px" });
      observer.observe(imagem);
    } else carregar();
  }
}

export { perfilDoMembro };
