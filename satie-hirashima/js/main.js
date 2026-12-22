// Satie Hirashima · prévia. Movimento do modelo Prudente (Profitize Build). O CSS vem em <link> no index.html.
window.__sitevivo = true; // avisa a trava do index.html que o JS subiu
import { criarScroll } from './motion/scroll.js';
import { foco } from './motion/foco.js';
import { hero } from './motion/hero.js';
import { trilho } from './motion/trilho.js';
import { barra } from './motion/barra.js';
import { scrollbar } from './motion/scrollbar.js';
import { montador } from './motion/montador.js';
import { abertura } from './motion/abertura.js';
import { fixo } from './motion/fixo.js';
import { comparador } from './motion/comparador.js';

const html = document.documentElement;
const reduzido = html.classList.contains('reduzido');

const cortina = abertura();
const lenis = criarScroll({ reduzido });
hero({ reduzido });
trilho({ reduzido });
montador();
comparador({ reduzido });
barra();
fixo();
scrollbar({ lenis });

// sem 3D nada se revela ao rolar (regra do Arthur): a frase do Sobre já vem escrita e assinada
document.querySelectorAll('[data-varredura]').forEach((el) => el.removeAttribute('data-varredura'));
document.querySelectorAll('[data-assina]').forEach((el) => el.classList.add('is-assinada'));

// a página "assenta" quando a letra e a primeira foto chegaram (ou em 1,2 s) e a cortina da abertura começou a
// subir: só então as peças da capa entram, por baixo dela
const primeira = document.querySelector('.hero__foto');
const chegou = Promise.all([document.fonts.ready, primeira?.decode ? primeira.decode().catch(() => {}) : null]);
Promise.all([Promise.race([chegou, new Promise((ok) => setTimeout(ok, 1200))]), cortina]).then(() => {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      html.classList.add('assentou');
      foco();
    }),
  );
});
