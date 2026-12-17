// Conexão · movimento da base Torra, sem biblioteca: a miniatura do título cresce até a tela cheia,
// as seções sobem com o topo em cúpula, o cardápio troca no círculo e o "Para levar" monta o pedido.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- abertura: o logo grande, uma vez por sessão ---------- */
  const intro = $('[data-intro]');
  if (intro) {
    let viu = false; try { viu = sessionStorage.getItem('conexao-intro') === '1'; } catch {}
    if (reduced || viu) intro.remove();
    else {
      try { sessionStorage.setItem('conexao-intro', '1'); } catch {}
      document.documentElement.classList.add('abrindo');
      requestAnimationFrame(() => intro.classList.add('is-in'));
      setTimeout(() => { intro.classList.add('is-out'); document.documentElement.classList.remove('abrindo'); }, 1500);
      setTimeout(() => intro.remove(), 2200);
    }
  }

  /* ---------- 1. hero: miniatura → tela cheia ---------- */
  const filme = $('[data-filme]');
  const frame = $('[data-frame]', filme);
  const thumb = $('[data-thumb]', filme);
  const fimg = $('img', frame);
  const wA = $('[data-w="a"]', filme), wB = $('[data-w="b"]', filme);
  const foot = $('[data-foot]', filme), shade = $('[data-shade]', filme), cap = $('[data-cap]', filme);
  let r0 = { x: 0, y: 0, w: 0, h: 0 }, W = 0, H = 0;
  function medir() {
    W = innerWidth; H = filme.querySelector('.filme__stage').clientHeight;
    const st = filme.querySelector('.filme__stage').getBoundingClientRect();
    wA.style.transform = wB.style.transform = '';
    const t = thumb.getBoundingClientRect();
    r0 = { x: t.left - st.left, y: t.top - st.top, w: t.width, h: t.height };
  }
  function hero() {
    const desceu = -filme.getBoundingClientRect().top;
    const e = reduced ? (desceu > H * 0.3 ? 1 : 0) : io(clamp(desceu / (H * 0.55)));
    const x = lerp(r0.x, 0, e), y = lerp(r0.y, 0, e), w = lerp(r0.w, W, e), h = lerp(r0.h, H, e);
    const s = Math.max(w / W, h / H);
    const fy = W < 900 ? 0.66 : 0.5;
    const ty = Math.min(y, Math.max(y + h - H * s, y + h / 2 - H * s * fy));
    fimg.style.transform = `translate(${(x + w / 2 - W * s / 2).toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
    frame.style.clipPath = `inset(${y.toFixed(1)}px ${(W - x - w).toFixed(1)}px ${(H - y - h).toFixed(1)}px ${x.toFixed(1)}px round ${lerp(6, 0, e).toFixed(1)}px)`;
    const mobile = W < 900;
    if (mobile) {
      wA.style.transform = `translateY(${-(r0.y - y) * 1.2}px)`;
      wB.style.transform = `translateX(${(x + w) - (r0.x + r0.w)}px)`;
    } else {
      wA.style.transform = `translateX(${x - r0.x}px)`;
      wB.style.transform = `translateX(${(x + w) - (r0.x + r0.w)}px)`;
    }
    wA.style.opacity = wB.style.opacity = String(1 - clamp((e - 0.55) / 0.35));
    foot.style.opacity = String(1 - clamp(e / 0.35));
    shade.style.opacity = String(clamp((e - 0.3) / 0.7));
    cap.classList.toggle('is-on', desceu > H * 0.6 && desceu < H * 1.3);
  }

  /* ---------- cúpulas entre seções ---------- */
  const domes = $$('[data-dome]');
  function cupulas() {
    if (reduced) return;
    const R = W < 900 ? 10 : 18;
    for (const s of domes) {
      const top = s.getBoundingClientRect().top;
      if (top > H || top < -2) { if (s._r !== 0) { s.style.clipPath = top > H ? `inset(0 round 50% 50% 0 0 / ${R}vh ${R}vh 0 0)` : 'none'; s._r = 0; } continue; }
      s._r = 1;
      const t = io(clamp(1 - top / H));
      const r = R * (1 - t);
      s.style.clipPath = r < 0.05 ? 'none' : `inset(0 round 50% 50% 0 0 / ${r.toFixed(2)}vh ${r.toFixed(2)}vh 0 0)`;
    }
  }

  /* ---------- nav e botão fixo ---------- */
  const nav = $('[data-nav]'), fixo = $('[data-fixo]'), levar = $('#levar');
  let ultimoY = scrollY;
  function barras() {
    const y = scrollY, desce = y > ultimoY + 2, sobe = y < ultimoY - 2;
    nav.classList.toggle('is-up', y > H * 0.5);
    if (desce && y > H * 0.5) nav.classList.add('is-hidden');
    if (sobe) nav.classList.remove('is-hidden');
    const lv = levar.getBoundingClientRect();
    fixo.classList.toggle('is-off', lv.top < H && lv.bottom > 0);
    ultimoY = y;
  }

  let pedido = false;
  function quadro() { pedido = false; hero(); cupulas(); barras(); }
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { medir(); pedir(); });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { medir(); quadro(); });
  medir(); quadro();
  addEventListener('load', () => { medir(); quadro(); });
  const reel = $('[data-reel]');
  if (reel && 'IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { if (!reduced) reel.play().catch(() => {}); } else reel.pause(); }), { rootMargin: '200px' }).observe(reel);

  /* ---------- 2. cardápio no círculo ---------- */
  const GRUPOS = [
    { nome: 'Pão de queijo', foto: 'fotos/mesa11.webp', alt: 'Pães de queijo no prato',
      pe: 'Tamanhos da linha Don Colonial · preços da loja: [preencher].',
      itens: [
        ['Tradicional', '25 g', 'O clássico, para o café da manhã ou da tarde.'],
        ['Quatro queijos', '25 g', 'Mais queijo na massa.'],
        ['Coquetel', '15 g', 'Pequeno, para beliscar.'],
        ['Lanche', '50 g', 'Dá para abrir e rechear.'],
        ['Super lanche', '80 g', 'O maior da linha.'],
      ] },
    { nome: 'Recheados', foto: 'fotos/forno11.webp', alt: 'Pão de queijo dourado na assadeira',
      pe: 'Recheados da linha Don Colonial · quais entram na loja e preços: [preencher].',
      itens: [
        ['Requeijão', '', ''], ['Calabresa', '', ''], ['Frango', '', ''], ['Doce de leite', '', ''], ['Goiabada', '', ''],
      ] },
    { nome: 'Café', foto: 'fotos/latte11.webp', alt: 'Café com leite visto de cima, sobre grãos',
      pe: 'Bebidas e preços do café: [preencher].',
      itens: [
        ['Café especial', 'SCA 80+', 'Grãos da Amiste Café, de Maringá.'], ['Bebidas da casa', '', '[preencher]'],
      ] },
  ];
  const titulo = $('[data-cat-titulo]'), fotoBox = $('[data-cat-foto]'), lista = $('[data-cat-lista]'), pe = $('[data-cat-pe]'), anel = $('.anel', fotoBox);
  const abas = $$('[data-cat]');
  let giro = 0;
  function mostrar(i, animar) {
    const g = GRUPOS[i];
    abas.forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    titulo.innerHTML = `<span><em>${g.nome}</em></span>`;
    lista.innerHTML = g.itens.map(([n, p, d], k) =>
      `<li style="animation-delay:${animar ? k * 0.06 : 0}s"><span class="item">${n}<i></i>${p ? `<small>${p}</small>` : ''}</span>${d ? `<p>${d}</p>` : ''}</li>`).join('');
    pe.textContent = g.pe;
    if (!animar) return;
    const img = new Image();
    img.src = g.foto; img.alt = g.alt; img.width = 900; img.height = 900; img.className = 'entra';
    fotoBox.append(img);
    img.addEventListener('animationend', () => $$('img', fotoBox).slice(0, -1).forEach((o) => o.remove()), { once: true });
    if (reduced) $$('img', fotoBox).slice(0, -1).forEach((o) => o.remove());
    giro += 30; anel.style.transform = `rotate(${giro}deg)`;
  }
  abas.forEach((b, k) => b.addEventListener('click', () => { if (b.getAttribute('aria-selected') !== 'true') mostrar(k, true); }));
  abas.forEach((b, k) => b.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const n = (k + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + abas.length) % abas.length;
    abas[n].focus(); mostrar(n, true);
  }));
  mostrar(0, false);

  /* ---------- 4. para levar: monta o pedido ---------- */
  const estado = { modo: 'congelado', sabor: 'Tradicional', tam: '25', qtd: '1000' };
  const NOME_TAM = { 15: 'Coquetel', 25: 'Tradicional', 50: 'Lanche', 80: 'Super lanche' };
  const qtdBox = $('[data-grupo="qtd"]'), qtdRot = $('[data-qtd-rotulo]');
  const saco = $('.pacote__saco');
  function qtdOpcoes() {
    // pacotes da Don Colonial: 1 kg em todos os tamanhos; 400 g só no coquetel e no tradicional
    if (estado.modo === 'congelado') {
      const pode400 = estado.tam === '15' || estado.tam === '25';
      if (!pode400 && estado.qtd !== '1000') estado.qtd = '1000';
      if (!['400', '1000'].includes(estado.qtd)) estado.qtd = '1000';
      qtdRot.textContent = 'Pacote';
      return [['400', '400 g', !pode400], ['1000', '1 kg', false]];
    }
    if (!['6', '12', '24'].includes(estado.qtd)) estado.qtd = '12';
    qtdRot.textContent = 'Quantidade';
    return [['6', '6 un.'], ['12', '12 un.'], ['24', '24 un.']];
  }
  function desenhar() {
    $$('.pilula', qtdBox).forEach((p) => p.remove());
    for (const [v, txt, off] of qtdOpcoes()) {
      const b = document.createElement('button');
      b.className = 'pilula'; b.dataset.v = v; b.textContent = txt; b.disabled = !!off;
      if (off) { b.title = 'Este tamanho só vem em 1 kg'; b.setAttribute('aria-label', txt + ', só em 1 kg para este tamanho'); }
      qtdBox.append(b);
    }
    $$('[data-grupo]').forEach((g) => $$('.pilula', g).forEach((p) => p.setAttribute('aria-pressed', String(p.dataset.v === estado[g.dataset.grupo]))));
    const congelado = estado.modo === 'congelado';
    const un = congelado ? Math.floor(Number(estado.qtd) / Number(estado.tam)) : Number(estado.qtd);
    $('[data-rende]').innerHTML = congelado
      ? `Rende cerca de <b>${un}</b> pães de queijo.`
      : `<b>${un}</b> pães de queijo quentinhos, prontos para levar.`;
    $('[data-p-sabor]').textContent = estado.sabor;
    $('[data-p-tam]').textContent = `Pão de queijo · ${estado.tam} g`;
    $('[data-p-peso]').textContent = congelado ? (estado.qtd === '1000' ? '1 kg' : '400 g') : `${estado.qtd} un.`;
  }
  $$('[data-grupo]').forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('.pilula');
    if (!b || b.disabled) return;
    estado[g.dataset.grupo] = b.dataset.v;
    desenhar();
    if (!reduced) { saco.classList.remove('balanca'); void saco.offsetWidth; saco.classList.add('balanca'); }
  }));
  desenhar();

  const nota = $('[data-reservar-nota]'), notaOrig = nota.textContent;
  $('[data-reservar]').addEventListener('click', async () => {
    const congelado = estado.modo === 'congelado';
    const oque = congelado
      ? `um pacote de ${estado.qtd === '1000' ? '1 kg' : '400 g'} de pão de queijo ${estado.sabor.toLowerCase()}, tamanho ${NOME_TAM[estado.tam].toLowerCase()} (${estado.tam} g), congelado`
      : `${estado.qtd} pães de queijo ${estado.sabor.toLowerCase()}, tamanho ${NOME_TAM[estado.tam].toLowerCase()} (${estado.tam} g), assados na hora`;
    const msg = `Oi! Vi o site da Conexão e queria reservar ${oque}. Quando posso retirar?`;
    try { await navigator.clipboard.writeText(msg); nota.textContent = 'Mensagem copiada. Cole no direct que abriu.'; }
    catch { nota.textContent = `Copie e mande no direct: "${msg}"`; }
    window.open('https://ig.me/m/conexaocafeepaodequeijo', '_blank', 'noopener');
    setTimeout(() => { nota.textContent = notaOrig; }, 8000);
  });
})();
