// O comparador de antes e depois (Meus resultados): o antes fica à esquerda da linha, o depois à direita. Arrastar a
// linha para a esquerda mostra mais o depois. Funciona com o dedo, o mouse e as setas do teclado. Quando a seção
// aparece, a linha vai e volta 3 vezes e para no meio, para mostrar que dá para arrastar.
export function comparador({ reduzido }) {
  document.querySelectorAll('[data-comparador]').forEach((caixa) => {
    const pega = caixa.querySelector('.comparador__pega');
    const antes = caixa.querySelector('.comparador__antes');
    const depois = caixa.querySelector('.comparador__depois');
    let pos = 50;
    let mexeu = false;
    let quadro = 0;

    const pintar = (p) => {
      pos = Math.min(100, Math.max(0, p));
      caixa.style.setProperty('--pos', `${pos}%`);
      pega.setAttribute('aria-valuenow', String(Math.round(pos)));
      // a etiqueta some quando a linha passa por cima dela
      caixa.classList.toggle('sem-antes', pos < 22);
      caixa.classList.toggle('sem-depois', pos > 78);
    };
    const parar = () => {
      mexeu = true;
      cancelAnimationFrame(quadro);
    };

    // arrastar: o dedo na horizontal move a linha; na vertical, a página continua rolando (touch-action: pan-y)
    const daPonta = (e) => {
      const r = caixa.getBoundingClientRect();
      pintar(((e.clientX - r.left) / r.width) * 100);
    };
    caixa.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      parar();
      caixa.setPointerCapture(e.pointerId);
      caixa.classList.add('is-arrasto');
      daPonta(e);
    });
    caixa.addEventListener('pointermove', (e) => {
      if (caixa.hasPointerCapture(e.pointerId)) daPonta(e);
    });
    const soltar = (e) => {
      if (caixa.hasPointerCapture?.(e.pointerId)) caixa.releasePointerCapture(e.pointerId);
      caixa.classList.remove('is-arrasto');
    };
    caixa.addEventListener('pointerup', soltar);
    caixa.addEventListener('pointercancel', soltar);

    pega.addEventListener('keydown', (e) => {
      const passo = e.shiftKey ? 20 : 5;
      const mapa = { ArrowLeft: -passo, ArrowDown: -passo, ArrowRight: passo, ArrowUp: passo };
      if (e.key in mapa) { e.preventDefault(); parar(); pintar(pos + mapa[e.key]); }
      if (e.key === 'Home') { e.preventDefault(); parar(); pintar(0); }
      if (e.key === 'End') { e.preventDefault(); parar(); pintar(100); }
    });

    // trocar de lugar (Pia 1 / Pia 2): as duas fotos mudam juntas e a linha volta ao meio
    const caso = caixa.closest('.caso');
    caso?.querySelectorAll('.troca').forEach((botao, _, todos) => {
      botao.addEventListener('click', () => {
        todos.forEach((b) => { b.classList.toggle('is-ativa', b === botao); b.setAttribute('aria-pressed', String(b === botao)); });
        antes.src = botao.dataset.antes;
        antes.alt = botao.dataset.altAntes;
        depois.src = botao.dataset.depois;
        depois.alt = botao.dataset.altDepois;
        pintar(50);
      });
    });

    // o convite: 3 idas e voltas que vão perdendo força, uma vez só, quando metade do comparador está na tela
    if (reduzido || !('IntersectionObserver' in window)) return;
    const olho = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      olho.disconnect();
      if (mexeu) return;
      const dura = 2700;
      let t0;
      const passo = (agora) => {
        if (mexeu) return;
        t0 ??= agora;
        const t = Math.min(1, (agora - t0) / dura);
        const forca = 22 * (1 - t) ** 1.4;
        pintar(50 + forca * Math.sin(t * Math.PI * 6));
        if (t < 1) quadro = requestAnimationFrame(passo);
        else pintar(50);
      };
      setTimeout(() => { if (!mexeu) quadro = requestAnimationFrame(passo); }, 350);
    }, { threshold: 0.5 });
    olho.observe(caixa);
  });
}
