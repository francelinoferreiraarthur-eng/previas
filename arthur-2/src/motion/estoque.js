// FARO: estoque filtrável + simulador "meu carro na troca" + links do WhatsApp com texto pronto.
// Dados e preços ilustrativos. A parcela usa a tabela Price com uma taxa ilustrativa (TAXA).
import gsap from 'gsap';

const CARROS = [
  { id: 'polo', nome: 'VW Polo 1.6 MSI', ano: 2017, km: 78000, preco: 62900, tipo: 'hatch', foto: 'polo', alt: 'VW Polo azul estacionado' },
  { id: 'hb20s', nome: 'Hyundai HB20S 1.0 Turbo', ano: 2020, km: 41000, preco: 74900, tipo: 'seda', foto: 'hb20s', alt: 'Sedã Hyundai preto na estrada' },
  { id: 'camry', nome: 'Toyota Camry XLE', ano: 2019, km: 52000, preco: 159900, tipo: 'seda', foto: 'camry', alt: 'Toyota Camry prata no pátio' },
  { id: 'bmw', nome: 'BMW 420i Coupé', ano: 2018, km: 47000, preco: 169900, tipo: 'cupe', foto: 'bmw-420i', alt: 'BMW Série 4 azul de lado' },
  { id: 'q5', nome: 'Audi Q5 Prestige', ano: 2019, km: 39000, preco: 189900, tipo: 'suv', foto: 'q5', alt: 'Audi Q5 branco de frente' },
  { id: 'gle', nome: 'Mercedes GLE 400', ano: 2018, km: 61000, preco: 289900, tipo: 'suv', foto: 'gle', alt: 'Mercedes GLE branca na garagem' },
];
const TAXA = 0.0169; // ao mês, ilustrativa
const brl = (v) => 'R$ ' + Math.round(v).toLocaleString('pt-BR');
const milhar = (v) => Math.round(v).toLocaleString('pt-BR');
const digitos = (s) => Number(String(s).replace(/\D/g, '')) || 0;
const wa = (texto) => 'https://wa.me/?text=' + encodeURIComponent(texto);

export const MSG = {
  geral: 'Olá! Vi o site da FARO Seminovos e quero falar sobre um carro.',
  procuro: 'Olá! Procuro um carro que não achei no estoque do site da FARO: ',
};

export function parcela(valor, n, i = TAXA) {
  if (valor <= 0) return 0;
  return (valor * i) / (1 - Math.pow(1 + i, -n));
}

export function estoque() {
  // links gerais do WhatsApp
  document.querySelectorAll('[data-wa]').forEach((a) => { a.href = wa(MSG[a.dataset.wa] || MSG.geral); });

  // ---------- cartas do estoque ----------
  const lista = document.getElementById('estoque-lista');
  const vazio = document.querySelector('.estoque__vazio');
  lista.innerHTML = CARROS.map((c) => `
    <li class="carta" data-tipo="${c.tipo}" data-preco="${c.preco}">
      <figure>
        <div class="carta__foto" data-foto="${c.foto}" role="img" aria-label="${c.alt}"></div>
        <figcaption>
          <b>${c.nome}</b>
          <span class="carta__dados">${c.ano} · ${milhar(c.km)} km</span>
          <strong class="carta__preco">${brl(c.preco)}</strong>
        </figcaption>
        <div class="carta__acoes">
          <a class="carta__sim" href="#troca" data-carro="${c.id}">Simular troca</a>
          <a class="carta__quero" href="${wa(`Olá! Tenho interesse no ${c.nome} ${c.ano}, ${milhar(c.km)} km, anunciado por ${brl(c.preco)} no site da FARO. Ainda está disponível?`)}" target="_blank" rel="noopener">Quero esse</a>
        </div>
      </figure>
    </li>`).join('');

  const filtro = { tipo: 'todos', preco: 'todos' };
  document.querySelectorAll('.filtros__linha').forEach((linha) => {
    linha.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      linha.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      filtro[linha.dataset.filtro] = b.dataset.v;
      aplicarFiltro();
    });
  });
  function aplicarFiltro() {
    let n = 0;
    lista.querySelectorAll('.carta').forEach((li) => {
      const okTipo = filtro.tipo === 'todos' || li.dataset.tipo === filtro.tipo;
      let okPreco = true;
      if (filtro.preco !== 'todos') {
        const [a, b] = filtro.preco.split('-').map((x) => Number(x) * 1000);
        const p = Number(li.dataset.preco);
        okPreco = p >= a && p < b;
      }
      const ok = okTipo && okPreco;
      if (ok && li.hidden) gsap.fromTo(li, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, ease: 'ob-out', clearProps: 'transform' });
      li.hidden = !ok;
      if (ok) n++;
    });
    vazio.hidden = n > 0;
    lista.scrollLeft = 0;
  }

  // a palavra gigante anda devagar atrás das cartas
  const sec = document.querySelector('.trabalhos');
  const palavra = sec.querySelector('.trabalhos__palavra');
  gsap.fromTo(palavra, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });

  // ---------- simulador ----------
  const $ = (id) => document.getElementById(id);
  const alvo = $('s-alvo'), modelo = $('s-modelo'), ano = $('s-ano'), km = $('s-km'), troca = $('s-troca'), entrada = $('s-entrada');
  const valor = $('s-valor'), conta = $('s-conta'), enviar = $('s-enviar');
  alvo.innerHTML = CARROS.map((c) => `<option value="${c.id}">${c.nome} ${c.ano} · ${brl(c.preco)}</option>`).join('');
  alvo.value = 'camry';
  const anoAtual = 2026;
  ano.innerHTML = '<option value="">Escolha</option>' + Array.from({ length: 20 }, (_, i) => anoAtual - i).map((a) => `<option>${a}</option>`).join('');
  let n = 48;

  // máscaras: km com ponto de milhar, dinheiro com R$
  km.addEventListener('input', () => { const d = digitos(km.value); km.value = d ? milhar(d) : ''; });
  [troca, entrada].forEach((el) => el.addEventListener('input', () => { const d = digitos(el.value); el.value = d ? brl(d) : ''; }));

  document.querySelector('.parcelas').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    n = Number(b.dataset.n);
    document.querySelectorAll('.parcelas button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    calcular();
  });
  document.getElementById('sim').addEventListener('input', calcular);
  document.getElementById('sim').addEventListener('submit', (ev) => ev.preventDefault());

  // "Simular troca" na carta escolhe o carro no simulador (a rolagem até #troca fica com o nav.js)
  lista.addEventListener('click', (ev) => {
    const a = ev.target.closest('.carta__sim');
    if (!a) return;
    alvo.value = a.dataset.carro;
    calcular();
    setTimeout(() => modelo.focus({ preventScroll: true }), 900);
  });

  let ultimo = 0;
  function calcular() {
    const c = CARROS.find((x) => x.id === alvo.value);
    const vTroca = digitos(troca.value), vEntrada = digitos(entrada.value);
    const financiar = Math.max(0, c.preco - vTroca - vEntrada);
    const p = parcela(financiar, n);
    // número rola até o valor novo
    const obj = { v: ultimo };
    gsap.to(obj, { v: p, duration: 0.5, ease: 'ob-out', onUpdate: () => { valor.textContent = financiar > 0 ? `${n}x de ${brl(obj.v)}` : 'Sem financiar'; } });
    ultimo = p;
    conta.textContent = `${brl(c.preco)} − ${brl(vTroca)} do seu carro − ${brl(vEntrada)} de entrada = ${brl(financiar)} a financiar`;

    const seu = modelo.value.trim() || '(modelo)';
    const linhas = [
      'Olá! Fiz a simulação de troca no site da FARO Seminovos.',
      '',
      `Carro que quero: ${c.nome} ${c.ano} (${brl(c.preco)})`,
      `Meu carro na troca: ${seu}${ano.value ? ', ' + ano.value : ''}${km.value ? ', ' + km.value + ' km' : ''}`,
      vTroca ? `Quanto espero por ele: ${brl(vTroca)}` : 'Quanto vale: quero a avaliação de vocês',
      `Entrada: ${brl(vEntrada)}`,
      financiar > 0 ? `Parcela simulada: ${n}x de ${brl(p)}` : 'Sem financiamento',
      '',
      'Podem avaliar meu carro? Mando as fotos aqui.',
    ];
    enviar.href = wa(linhas.join('\n'));
  }
  calcular();
}
