// Fotos: cada [data-foto="pasta/nome"] recebe /img/pasta/nome.webp como fundo, carregado só perto da tela.
// FOTOS lista as que já existem; as outras ficam no cinza do lugar (secoes.css).

export function fotos() {
  const els = [...document.querySelectorAll('[data-foto]')];
  const carregar = (el) => { el.style.backgroundImage = `url(fotos/${el.dataset.foto}.jpg)`; };
  if (!('IntersectionObserver' in window)) { els.forEach(carregar); return; }
  const io = new IntersectionObserver((entradas) => {
    for (const en of entradas) if (en.isIntersecting) { carregar(en.target); io.unobserve(en.target); }
  }, { rootMargin: '120% 0px' });
  els.forEach((el) => io.observe(el));
}
