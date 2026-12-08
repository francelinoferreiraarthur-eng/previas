// A abertura (o nome se desenhando e a cortina subindo) é toda em CSS. Aqui só: avisar quando a cortina começa a
// subir (a capa entra por baixo dela), tirar o elemento no fim e lembrar na sessão que ela já tocou.
const SOBE = 1550; // ms até a cortina começar a subir (igual ao atraso da animação "cortina" no CSS)

export function abertura() {
  const el = document.querySelector('[data-abertura]');
  if (!el) return Promise.resolve();
  const inicio = typeof window.__aberturaInicio === 'number' ? window.__aberturaInicio : performance.now();
  let saiu = false;
  const sair = () => {
    if (saiu) return;
    saiu = true;
    try { sessionStorage.setItem('satie-abertura', '1'); } catch {}
    el.remove();
  };
  el.addEventListener('animationend', (e) => { if (e.animationName === 'cortina') sair(); });
  setTimeout(sair, SOBE + 1600); // segurança: se a animação não terminar (aba escondida), some do mesmo jeito
  return new Promise((ok) => setTimeout(ok, Math.max(0, SOBE - 150 - (performance.now() - inicio))));
}
