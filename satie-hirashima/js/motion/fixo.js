// O botão fixo do celular: aparece depois da capa e some quando o montador ou o rodapé estão na tela.
export function fixo() {
  const el = document.querySelector('[data-fixo]');
  const capa = document.querySelector('.hero');
  const fim = [document.querySelector('#contato'), document.querySelector('.rodape')].filter(Boolean);
  if (!el || !capa) return;
  const estado = { capa: true, fim: new Set() };
  const pintar = () => el.classList.toggle('is-vista', !estado.capa && estado.fim.size === 0);
  new IntersectionObserver(([e]) => { estado.capa = e.isIntersecting; pintar(); }, { rootMargin: '0px 0px -35% 0px' }).observe(capa);
  const olho = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? estado.fim.add(e.target) : estado.fim.delete(e.target)));
    pintar();
  });
  fim.forEach((f) => olho.observe(f));
}
