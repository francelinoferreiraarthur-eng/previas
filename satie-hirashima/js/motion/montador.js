// O montador da mensagem: o tipo de negócio e o que mais pesa viram uma mensagem pronta. Com o WhatsApp dela no
// data-whatsapp, o envio abre a conversa com a mensagem; sem ele, a mensagem é copiada e o direct do Instagram abre.
const DORES = {
  custos: 'o que mais pesa hoje são os custos e a margem',
  equipe: 'o que mais pesa hoje é organizar a equipe e a escala',
  processos: 'o que mais pesa hoje é a rotina, que ainda depende de improviso',
  cardapio: 'o que mais pesa hoje é o cardápio, que não vende como deveria',
  dono: 'o que mais pesa hoje é que tudo ainda depende de mim',
  implantacao: 'preciso de ajuda com a implantação: ainda não sei por onde começar',
};

const juntar = (itens) => (itens.length < 2 ? itens.join('') : `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`);

async function copiar(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(campo);
    campo.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    campo.remove();
    return ok;
  }
}

export function montador() {
  const form = document.querySelector('[data-montador]');
  if (!form) return;
  const saida = form.querySelector('[data-mensagem]');
  const nota = form.querySelector('[data-nota]');
  const rotuloEnviar = form.querySelector('[data-enviar-texto]');
  const zap = (form.dataset.whatsapp || '').replace(/\D/g, '');
  const insta = form.dataset.instagram;
  const notaPadrao = nota.textContent;
  if (zap) {
    rotuloEnviar.textContent = 'Conversar comigo';
    nota.textContent = 'Abre o WhatsApp com a mensagem pronta.';
  }

  const outro = form.querySelector('[data-outro]');
  const campoOutro = outro && outro.querySelector('input');
  const mensagem = () => {
    const negocio = form.elements.negocio.value;
    const quem = negocio === 'abrir' ? 'Penso em abrir um negócio' : `Tenho ${negocio}`;
    const escolha = form.elements.dor.value;
    let dor = DORES[escolha];
    if (escolha === 'outro') {
      const texto = (campoOutro?.value || '').trim().replace(/[.!?]+$/, '');
      dor = texto ? `queria falar sobre isto: ${texto}` : 'queria falar sobre o meu negócio';
    }
    const sinais = [...document.querySelectorAll('[data-raiox] input:checked')].map((c) => c.value);
    const extra = sinais.length ? ` No cardápio: ${juntar(sinais)}.` : '';
    return `Oi, Satie! ${quem} e ${dor}.${extra} Podemos conversar?`;
  };
  let espera;
  const atualizar = () => {
    saida.classList.add('is-trocando');
    clearTimeout(espera);
    espera = setTimeout(() => {
      saida.textContent = mensagem();
      saida.classList.remove('is-trocando');
    }, 160);
    nota.classList.remove('is-ok');
    nota.textContent = zap ? 'Abre o WhatsApp com a mensagem pronta.' : notaPadrao;
  };
  form.addEventListener('change', (e) => {
    // "Outro" abre um campo para a pessoa escrever
    if (outro && e.target.name === 'dor') {
      outro.hidden = e.target.value !== 'outro';
      if (!outro.hidden) campoOutro.focus({ preventScroll: true });
    }
    atualizar();
  });
  campoOutro?.addEventListener('input', atualizar);
  campoOutro?.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  // o raio-x rápido do diagnóstico: o que a pessoa marcar entra na mensagem
  const raiox = document.querySelector('[data-raiox]');
  if (raiox) {
    const notaRaiox = document.querySelector('[data-raiox-nota]');
    const textoRaiox = notaRaiox && notaRaiox.querySelector('[data-raiox-texto]');
    raiox.addEventListener('change', () => {
      const n = raiox.querySelectorAll('input:checked').length;
      if (textoRaiox) textoRaiox.textContent = n ? `${n} ${n === 1 ? 'sinal marcado vai' : 'sinais marcados vão'} junto na sua mensagem.` : 'Marque o raio-x da foto: ele vai junto na sua mensagem.';
      if (notaRaiox) notaRaiox.classList.toggle('is-marcado', n > 0);
      atualizar();
    });
  }

  // o botão do diagnóstico já chega com "Cardápio" marcado
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-dor]');
    if (!link) return;
    const opcao = form.querySelector(`input[name="dor"][value="${link.dataset.dor}"]`);
    if (opcao && !opcao.checked) {
      opcao.checked = true;
      atualizar();
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const texto = mensagem();
    if (zap) {
      window.open(`https://wa.me/${zap}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
      return;
    }
    // a janela abre já no clique (senão o navegador bloqueia) e a mensagem vai junto para a área de transferência
    const janela = window.open(`https://ig.me/m/${insta}`, '_blank', 'noopener');
    const ok = await copiar(texto);
    nota.textContent = ok ? 'Mensagem copiada. No direct, é só colar.' : 'Abrimos o direct. Copie a mensagem acima e cole lá.';
    nota.classList.add('is-ok');
    if (!janela) location.href = `https://ig.me/m/${insta}`;
  });
}
