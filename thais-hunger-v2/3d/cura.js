// Hérnia de disco lombar (L4-L5), da lesão à recuperação.
// Anatomia: Z-Anatomy (CC BY-SA 4.0), baseada em BodyParts3D © DBCLS (CC BY-SA 2.1 JP). Hérnia, células e efeitos são ilustração.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const PMAX = 6.6;

export function progresso(palco) {
  const r = palco.getBoundingClientRect();
  return cl(-r.top / Math.max(1, r.height - innerHeight)) * PMAX;
}

// câmeras por fase: [posição, alvo]
const CAM = [
  [V(3.3, 0.5, 1.0), V(0.0, 0.02, -0.1)],   // 0 coluna saudável (lateral)
  [V(0.449, 1.859, 0.548), V(0.06, -0.02, -0.1)], // 1 lesão (de cima, corte no disco)
  [V(5.6, -0.6, 1.7), V(0.3, -0.95, -0.25)],// 2 nervo irritado (aberto, ciático)
  [V(0.56, 1.82, 0.49), V(0.1, -0.02, -0.15)],  // 3 o corpo reage
  [V(0.22, 1.97, 0.36), V(0.06, -0.02, -0.12)],   // 4 reabsorção (de cima, como na ressonância)
  [V(2.19, 0.68, -2.88), V(0.0, 0.05, -0.22)],   // 5 reabilitação (posterior)
  [V(2.94, 0.92, -1.91), V(0.0, 0.08, -0.1)],    // 6 recuperado
];

function celulaGeo(seed) {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3();
  let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const pods = [0, 1, 2].map(() => V(rnd() - .5, rnd() - .5, rnd() - .5).normalize());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let h = 1 + .07 * Math.sin(v.x * 4 + seed) * Math.sin(v.y * 5 + seed * 2) * Math.sin(v.z * 3 + seed * 3) + .02 * Math.sin(v.x * 9 + v.y * 7 + seed);
    for (const d of pods) h += .5 * Math.pow(Math.max(0, v.dot(d)), 14);
    v.multiplyScalar(h); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

function bolhaGeo() {
  // vértices unidos: normais suaves (sem cara de cristal facetado)
  const g0 = new THREE.IcosahedronGeometry(1, 5); g0.deleteAttribute('normal'); g0.deleteAttribute('uv');
  const g = mergeVertices(g0), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const h = 1 + .09 * Math.sin(v.x * 4.1 + 1) * Math.sin(v.y * 3.3 + 2) + .06 * Math.sin(v.z * 6.7 + v.x * 3.1) + .03 * Math.sin(v.y * 11 + v.z * 9);
    v.multiplyScalar(h); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

function brilhoTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// injeta posição do objeto no shader (para anéis do disco, pulsos do nervo e dissolução)
function comPos(mat, uni, frag, emis, fim) {
  mat.customProgramCacheKey = () => frag + '|' + (emis || '') + '|' + (fim || '');
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    const decl = Object.keys(uni).map(k => `uniform ${typeof uni[k].value === 'number' ? 'float' : uni[k].value.isVector2 ? 'vec2' : 'vec3'} ${k};`).join('\n');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\n' + decl + `
      float hsh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float rui(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hsh(i), hsh(i + vec3(1,0,0)), f.x), mix(hsh(i + vec3(0,1,0)), hsh(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hsh(i + vec3(0,0,1)), hsh(i + vec3(1,0,1)), f.x), mix(hsh(i + vec3(0,1,1)), hsh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + frag)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (emis || ''))
      .replace('#include <opaque_fragment>', (fim || '') + '\n#include <opaque_fragment>');
  };
}

export async function iniciar(reduz) {
  const secao = document.getElementById('cura'), palco = document.getElementById('cura-palco'), tela = document.getElementById('cura-tela');
  const cv = document.getElementById('cura-c'), caixa = document.getElementById('cura-etqs');
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.02;
  R.localClippingEnabled = true; R.setClearColor(0x000000, 0);
  const S = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const cam = new THREE.PerspectiveCamera(30, 1, .05, 80);
  const luzA = new THREE.DirectionalLight('#fff3e6', 2.3); luzA.position.set(-2.5, 4, 2.5); S.add(luzA);
  const luzB = new THREE.DirectionalLight('#ffc9bd', 1.5); luzB.position.set(3, 1.2, -3.5); S.add(luzB);
  const luzC = new THREE.DirectionalLight('#cfe0ff', .55); luzC.position.set(0, -3, 2); S.add(luzC);
  S.add(new THREE.AmbientLight('#ffffff', .18));

  const dl = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
  const g = await new GLTFLoader().setDRACOLoader(dl).loadAsync(new URL('coluna.glb', import.meta.url).href);
  dl.dispose();
  const P = {}; g.scene.traverse(o => { if (o.isMesh) P[o.name] = o; });
  g.scene.updateMatrixWorld(true);

  // ---------- materiais
  const U = { uT: { value: 0 }, uTear: { value: 0 }, uDir: { value: new THREE.Vector2(.45, -.89) }, uDor: { value: 0 }, uDiss: { value: 0 } };
  const cortaCima = new THREE.Plane(V(0, -1, 0), .82);   // nada de nervo acima de L3
  const cortaDisco = new THREE.Plane(V(0, -1, 0), 99);   // corte na altura do disco quando L4 sai
  const cortaSecao = new THREE.Plane(V(0, -1, 0), 99);   // corte no meio do disco (vista de ressonância)
  const osso = () => new THREE.MeshPhysicalMaterial({ color: '#eadfcb', roughness: .6, clearcoat: .22, clearcoatRoughness: .55, sheen: .5, sheenRoughness: .6, sheenColor: new THREE.Color('#fff0dc') });
  const ossoFixo = osso(), ossoTampa = osso();
  const discoMat = () => new THREE.MeshPhysicalMaterial({ color: '#cddfe6', roughness: .36, clearcoat: .55, clearcoatRoughness: .35, sheen: .4, sheenColor: new THREE.Color('#f2fbff') });
  const discoAlvo = discoMat(); discoAlvo.clippingPlanes = [cortaSecao];
  comPos(discoAlvo, { uTear: U.uTear, uDir: U.uDir }, `
    float rr = length(vP.xz);
    float lam = pow(sin(rr * 210.0 + rui(vP * 18.0) * 1.6) * .5 + .5, 1.4);
    float dentro = gl_FrontFacing ? 0.0 : 1.0;
    diffuseColor.rgb = mix(diffuseColor.rgb * (.93 + .09 * lam), mix(vec3(.50, .62, .70), vec3(.93, .96, .97), lam), dentro);
    vec2 dd = normalize(vP.xz + 1e-5);
    float cone = smoothstep(.885, .965, dot(dd, normalize(uDir)) + (rui(vP * 46.0) - .5) * .05);
    float alc = 1.0 - smoothstep(uTear * .32 - .04, uTear * .32, rr);
    float rasgo = cone * alc * step(.001, uTear);
    float bordaR = rasgo * (1.0 - smoothstep(.93, .99, dot(dd, normalize(uDir)) + (rui(vP * 46.0) - .5) * .05));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .70, .90), rasgo);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .30, .38), bordaR * .8);`, 'totalEmissiveRadiance += vec3(.22, .42, .58) * rasgo * .5 + diffuseColor.rgb * .3 * dentro;');
  const discoOutros = discoMat(), discoTampa = discoMat();
  const gel = new THREE.MeshPhysicalMaterial({ color: '#6fa9d4', emissive: '#2f6f9e', emissiveIntensity: .3, roughness: .22, clearcoat: 1, clearcoatRoughness: .12, sheen: .3, sheenColor: new THREE.Color('#e9f7ff') });
  const nucleoMat = gel.clone(); nucleoMat.clippingPlanes = [cortaSecao];
  const nervoMat = () => new THREE.MeshPhysicalMaterial({ color: '#efc35a', roughness: .42, sheen: .7, sheenColor: new THREE.Color('#fff3b8'), clippingPlanes: [cortaCima, cortaDisco], side: THREE.DoubleSide });
  const nervo = nervoMat(), nervoTampa = nervoMat();
  // nervo acima de L3 some aos poucos (sem ponta cortada reta)
  // (escurece junto com a transparência: sem isso a ponta vermelha/amarela parece uma chama)
  const someNoAlto = 'float topo = smoothstep(.5, .7, vP.y); diffuseColor.a *= 1.0 - topo;';
  const apagaTopo = 'outgoingLight = mix(outgoingLight, vec3(.063), topo);';  // .063 = grafite do fundo antes do tone mapping
  nervo.transparent = true; comPos(nervo, {}, someNoAlto, '', apagaTopo);
  const dor = nervoMat(); dor.transparent = true;
  comPos(dor, { uDor: U.uDor, uT: U.uT }, `
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .2, .12), uDor);
    float topo = smoothstep(.5, .7, vP.y); diffuseColor.a *= 1.0 - topo;
    float pul = pow(.5 + .5 * sin(vP.y * 13.0 + uT * 5.5), 7.0);`, 'totalEmissiveRadiance += vec3(1.0, .24, .1) * uDor * (.28 + .9 * pul);', apagaTopo);
  // multífidos cortados no topo de L3, como num atlas de anatomia (antes sumiam num véu vermelho translúcido)
  const cortaMus = new THREE.Plane(V(0, -1, 0), .668);
  const musculo = new THREE.MeshPhysicalMaterial({ color: '#b44c40', roughness: .5, sheen: .9, sheenRoughness: .45, sheenColor: new THREE.Color('#ff9f8f'), clearcoat: .35, clearcoatRoughness: .4, emissive: '#ff5a44', emissiveIntensity: 0, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, clippingPlanes: [cortaMus] });
  comPos(musculo, {}, `
    float corte = gl_FrontFacing ? 0.0 : 1.0;
    float fibra = rui(vec3(vP.x * 140.0, vP.y * 18.0, vP.z * 140.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .14, .12) * (.82 + .36 * fibra), corte);`, 'totalEmissiveRadiance += vec3(.26, .06, .05) * corte * (.8 + .4 * fibra);');
  { // músculo um pouco inflado para cobrir onde o osso atravessa a malha
    const ob = musculo.onBeforeCompile;
    musculo.onBeforeCompile = sh => { ob(sh); sh.vertexShader = sh.vertexShader.replace('vP = position;', 'vP = position;\ntransformed += objectNormal * .02;'); };
    musculo.customProgramCacheKey = () => 'musculo-inflado'; }
  const fantasma = new THREE.MeshStandardMaterial({ color: '#efe4d2', roughness: .8, transparent: true, opacity: 0, depthWrite: false });

  const tampa = new THREE.Group(), base = new THREE.Group(); S.add(base); base.add(tampa);
  const qual = n => /^(L3|L4)$/.test(n) ? ossoTampa : /^(L5|Sacro)$/.test(n) ? ossoFixo : n === 'DiscoL4L5' ? discoAlvo : n === 'DiscoL3L4' ? discoTampa : /^Disco/.test(n) ? discoOutros
    : n === 'Nucleo' ? nucleoMat : /^(RaizL5E|PonteE|CiaticoE)$/.test(n) ? dor : /^(RaizL3|RaizL4)$/.test(n) ? nervoTampa : /Raiz|Tronco|Ciatico|Plexo/.test(n) ? nervo : /Multifido/.test(n) ? musculo : fantasma;
  for (const n in P) { const o = P[n]; o.material = qual(n); o.renderOrder = /Disco/.test(n) ? 2 : 0; (/^(L3|L4|DiscoL3L4|RaizL3|RaizL4)$/.test(n) ? tampa : base).attach(o); }

  // ---------- pontos de referência a partir da geometria real
  const caixaDe = o => new THREE.Box3().setFromObject(o);
  const verts = o => { const a = o.geometry.attributes.position, out = []; for (let i = 0; i < a.count; i++) out.push(V(a.getX(i), a.getY(i), a.getZ(i)).applyMatrix4(o.matrixWorld)); return out; };
  const dir = V(.45, 0, -.89).normalize();
  let borda = null, best = -1e9;
  for (const v of verts(P.DiscoL4L5)) { if (Math.abs(v.y) > .05) continue; const d = v.dot(dir); if (d > best) { best = d; borda = v; } }
  const raiz = verts(P.RaizL5E); let perto = raiz[0];
  for (const v of raiz) if (v.distanceTo(borda) < perto.distanceTo(borda)) perto = v;
  const nucC = caixaDe(P.Nucleo).getCenter(V(0, 0, 0));
  const hC = borda.clone().lerp(perto, .5); const hR = Math.min(.085, Math.max(.05, borda.distanceTo(perto) * .62));
  U.uDir.value.set(hC.x - nucC.x, hC.z - nucC.z).normalize();

  // tampa do corte: seção limpa do disco (anéis, gel no centro, fissura), desenhada só onde o disco cortado existe (stencil)
  const stOp = (lado, op) => new THREE.MeshBasicMaterial({ side: lado, clippingPlanes: [cortaSecao], colorWrite: false, depthWrite: false, depthTest: false,
    stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
  for (const o of [P.DiscoL4L5, P.Nucleo]) for (const [lado, op] of [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]]) {
    const m = new THREE.Mesh(o.geometry, stOp(lado, op)); m.renderOrder = 2.1; o.add(m);
  }
  const nb = caixaDe(P.Nucleo);
  const capMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .5, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
    stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp });
  comPos(capMat, { uTear: U.uTear, uDir: U.uDir, uDiss: U.uDiss, uNuc: { value: new THREE.Vector2(nucC.x, nucC.z) }, uNucR: { value: new THREE.Vector2((nb.max.x - nb.min.x) * .5, (nb.max.z - nb.min.z) * .5) } }, `
    vec2 q = vP.xz; float rr = length(q);
    float lam = pow(sin(rr * 210.0 + rui(vP * 18.0) * 1.6) * .5 + .5, 1.4);
    vec3 cor = mix(vec3(.42, .52, .60), vec3(.86, .90, .93), lam);
    float nuc = 1.0 - smoothstep(.8, 1.15, length((q - uNuc) / uNucR) + (rui(vP * 30.0) - .5) * .18);
    cor = mix(cor, vec3(.42, .70, .90), nuc);
    float ang = dot(normalize(q - uNuc + 1e-5), normalize(uDir)) + (rui(vP * 46.0) - .5) * .05;
    float cone = smoothstep(.885, .965, ang);
    float alc = 1.0 - smoothstep(uTear * .32 - .04, uTear * .32, length(q - uNuc));
    float rasgo = cone * alc * step(.001, uTear) * (1.0 - nuc);
    float bordaR = rasgo * (1.0 - smoothstep(.93, .99, ang));
    float cic = smoothstep(.2, 1.0, uDiss);
    vec3 gelR = mix(vec3(.42, .70, .90), vec3(.66, .70, .74), cic);
    cor = mix(cor, gelR, rasgo);
    cor = mix(cor, vec3(.24, .30, .38), bordaR * .8 * (1.0 - .5 * cic));
    diffuseColor.rgb = cor * .62;`, 'totalEmissiveRadiance += diffuseColor.rgb * .1 + vec3(.08, .26, .46) * (nuc + rasgo * (1.0 - cic)) * .55;');
  const capGeo = new THREE.PlaneGeometry(.9, .9); capGeo.rotateX(-Math.PI / 2);
  const tampaCorte = new THREE.Mesh(capGeo, capMat); tampaCorte.renderOrder = 2.2; tampaCorte.visible = false; base.add(tampaCorte);

  // hérnia: o núcleo escapa pela fissura
  const bolha = new THREE.Mesh(bolhaGeo(), gel.clone()); bolha.material.clippingPlanes = null;
  comPos(bolha.material, { uDiss: U.uDiss }, `if (rui(vP * 7.0) < uDiss) discard;`, 'totalEmissiveRadiance += vec3(.9,.5,.35) * smoothstep(uDiss, uDiss + .08, rui(vP * 7.0)) * step(.01, uDiss) * (1.0 - smoothstep(uDiss, uDiss + .08, rui(vP * 7.0))) * 2.0;');
  bolha.position.copy(hC); base.add(bolha);
  const pescoco = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 8, 16), bolha.material);
  base.add(pescoco);
  // inflamação
  const tex = brilhoTex();
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ff6a3d', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  brilho.position.copy(hC); brilho.scale.setScalar(hR * 7); base.add(brilho);
  // células de defesa (macrófagos)
  const celMat = new THREE.MeshPhysicalMaterial({ color: '#f7cdc2', roughness: .22, sheen: 1, sheenColor: new THREE.Color('#fff0ea'), clearcoat: .8, clearcoatRoughness: .2, transparent: true, opacity: 0, depthWrite: false });
  comPos(celMat, {}, '', 'float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0); totalEmissiveRadiance += vec3(1.0, .62, .55) * fr * .9;');
  const nucCel = new THREE.MeshStandardMaterial({ color: '#a8495c', roughness: .5, emissive: '#5a1626', emissiveIntensity: .4, transparent: true, opacity: 0 });
  const nucGeo = new THREE.IcosahedronGeometry(.42, 3);
  const cels = [];
  for (let i = 0; i < 13; i++) {
    const m = new THREE.Mesh(celulaGeo(i + 1), celMat); m.renderOrder = 3; const a = i * 2.399, el = (i % 5) / 5 - .35;
    const nc = new THREE.Mesh(nucGeo, nucCel); nc.position.set(.12, -.05, .08); m.add(nc);
    const alvo = hC.clone().add(V(Math.cos(a) * Math.cos(el), Math.sin(el) * .8 + .15, Math.sin(a) * Math.cos(el)).multiplyScalar(hR * 1.25));
    const longe = hC.clone().add(V(Math.cos(a), .55 + (i % 3) * .2, Math.sin(a)).multiplyScalar(.34 + (i % 4) * .07));
    m.userData = { alvo, longe, r: .026 + (i % 4) * .005, d: i * .014, f: i * 1.7 };
    m.scale.setScalar(0); base.add(m); cels.push(m);
  }

  // ---------- etiquetas
  const ancora = {
    l4: (() => { const b = caixaDe(P.L4), c = b.getCenter(V(0, 0, 0)); return V(b.max.x - .12, c.y, b.max.z - .18); })(),
    disco: (() => { const b = caixaDe(P.DiscoL4L5); return V(b.max.x - .02, 0, (b.max.z + b.min.z) / 2 + .04); })(),
    raiz: raiz.reduce((a, v) => v.x > a.x ? v : a, raiz[0]).clone(),
    nucleo: nucC.clone().add(V(0, .05, .02)),
    fissura: nucC.clone().lerp(borda, .62).add(V(0, .085, 0)),
    hernia: hC.clone().add(V(0, hR * .7, 0)),
    raizL5: perto.clone().lerp(raiz.reduce((a, v) => v.x > a.x ? v : a, raiz[0]), .6),
    ciatico: (() => { const c = verts(P.CiaticoE); return c.reduce((a, v) => Math.abs(v.y + 1.7) < Math.abs(a.y + 1.7) ? v : a, c[0]).clone(); })(),
    celulas: cels[2].userData.alvo.clone(),
    inflam: hC.clone().add(V(-hR * .3, hR * 1.1, -hR * .2)),
    fragmento: hC.clone().add(V(0, hR * .2, 0)),
    multifido: (() => { const c = verts(P.MultifidoE); return c.reduce((a, v) => (Math.abs(v.y - .05) < .06 && v.z < a.z) ? v : a, c[0]).clone(); })(),
  };
  const ETQ = [
    ['l4', 'Vértebra L4', [0]], ['disco', 'Disco L4-L5', [0]], ['raiz', 'Raiz L5', [0]],
    ['nucleo', 'Núcleo pulposo', [1], 'e'], ['fissura', 'Fissura no anel fibroso', [1], 'd'], ['hernia', 'Hérnia', [1], 'e'],
    ['raizL5', 'Raiz L5 irritada', [2]], ['ciatico', 'Nervo ciático', [2]],
    ['celulas', 'Células de defesa (ampliadas)', [3], 'd'], ['inflam', 'Inflamação local', [3], 'e'],
    ['fragmento', 'Fragmento diminuindo', [4]], ['multifido', 'Multífidos', [5]],
  ].map(([k, t, fs, lado]) => { const el = document.createElement('div'); el.className = 'etq'; el.innerHTML = '<span>' + t + '</span>'; caixa.appendChild(el); return { el, p: ancora[k], fs, lado, w: 0 }; });
  // aviso do corte: nas fases 01–04 a L4 sai de cima para o disco aparecer por dentro
  const vista = document.createElement('div'); vista.className = 'vista'; vista.textContent = 'Vértebra L4 afastada para mostrar o disco'; caixa.appendChild(vista);

  // ---------- tamanho
  let W = 1, H = 1, ultSobe = -1;
  const medir = () => { const r = tela.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); R.setSize(W, H, false); cam.aspect = W / H; ultSobe = -1; cam.updateProjectionMatrix(); ETQ.forEach(e => { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight || 22; }); };
  new ResizeObserver(medir).observe(tela); medir();

  // ---------- quadro
  const pos = V(0, 0, 0), alvo = V(0, 0, 0), tmp = V(0, 0, 0), ax = V(0, 1, 0), oA = V(0, 0, 0), oB = V(0, 0, 0);
  const qR = new THREE.Quaternion(), qU = new THREE.Quaternion(), qI = new THREE.Quaternion();
  let vis = true, t0 = performance.now(), ult = -1;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) loop(); }, { rootMargin: '200px 0px' }).observe(palco);
  function camera(p, t) {
    const k = Math.min(CAM.length - 1, Math.floor(p)), f = p - k, k2 = Math.min(CAM.length - 1, k + 1);
    const u = ss(.5, 1, f);
    alvo.lerpVectors(CAM[k][1], CAM[k2][1], u);
    // entre uma fase e outra a câmera gira em volta do alvo, sem chegar perto do modelo no meio do caminho
    oA.subVectors(CAM[k][0], CAM[k][1]); oB.subVectors(CAM[k2][0], CAM[k2][1]);
    const la = oA.length(), lb = oB.length();
    qR.setFromUnitVectors(oA.normalize(), oB.normalize()); qU.slerpQuaternions(qI, qR, u);
    // tela em retrato: afasta para caber
    const asp = W / H, afasta = asp < 1 ? Math.pow(1 / asp, 1.3) : 1;
    tmp.copy(oA).applyQuaternion(qU).multiplyScalar((la + (lb - la) * u) * afasta);
    if (!reduz) { const gira = .05 * Math.sin(t * .25) + ss(5.9, 6.6, p) * .35 * Math.sin(t * .18); tmp.applyAxisAngle(ax, gira); }
    cam.position.copy(alvo).add(tmp); cam.lookAt(alvo);
    // celular: nas fases sem o aviso da L4 (00, 05, 06) o modelo sobe no quadro, sem faixa vazia em cima
    const sobe = asp < 1 ? .16 * (1 - ss(.45, .95, p) * (1 - ss(4.74, 5.05, p))) : 0;
    if (Math.abs(sobe - ultSobe) > 1e-4) { if (sobe > 1e-4) cam.setViewOffset(W, H, 0, H * sobe, W, H); else cam.clearViewOffset(); ultSobe = sobe; }
  }
  function quadro(t) {
    const p = progresso(palco);
    U.uT.value = reduz ? 0 : t;
    // L4 sobe e some, depois volta
    const fora = ss(.45, .95, p) * (1 - ss(4.74, 5.05, p));
    tampa.position.y = fora * .75;
    const opT = 1 - ss(.45, .8, p) * (1 - ss(4.72, 4.8, p));
    for (const m of [ossoTampa, discoTampa, nervoTampa]) { m.transparent = true; m.opacity = (m === discoTampa ? .62 : 1) * opT; m.depthWrite = m !== discoTampa && opT > .98; }
    tampa.visible = opT > .01;
    cortaDisco.constant = fora > .02 ? .105 + (1 - fora) * 1.2 : 99;
    cortaSecao.constant = fora > .02 ? .015 + Math.pow(1 - fora, 2) * 1.5 : 99;
    tampaCorte.visible = fora > .02; tampaCorte.position.y = Math.min(cortaSecao.constant, 2);
    // carga no disco (fase 0)
    const carga = reduz ? 0 : (1 - ss(.25, .5, p)) * (.5 + .5 * Math.sin(t * 2.2));
    tampa.position.y -= carga * .012; P.DiscoL4L5.scale.y = 1 - carga * .05; P.Nucleo.scale.set(1 + carga * .06, 1 - carga * .08, 1 + carga * .06);
    // lesão
    U.uTear.value = ss(1.0, 1.32, p) * (1 - .55 * ss(4.0, 4.6, p));
    const sai = ss(1.12, 1.62, p), some = ss(4.0, 4.62, p);
    const esc = sai * (1 - .8 * some);
    bolha.scale.setScalar(Math.max(1e-4, hR * esc * (1 + (reduz ? 0 : .03 * Math.sin(t * 3)))));
    bolha.position.lerpVectors(nucC.clone().lerp(hC, .55), hC, sai);
    U.uDiss.value = ss(4.12, 4.72, p) * 1.05;
    bolha.visible = esc > .002 && U.uDiss.value < 1;
    // pescoço entre núcleo e hérnia
    const a = nucC.clone().lerp(hC, .35), b = bolha.position, L = a.distanceTo(b);
    pescoco.visible = false; // a ligação núcleo → hérnia aparece na própria fissura do corte
    pescoco.position.lerpVectors(a, b, .5); pescoco.quaternion.setFromUnitVectors(V(0, 1, 0), tmp.subVectors(b, a).normalize());
    const rn = hR * .38 * sai * (1 - some);
    pescoco.scale.set(Math.max(1e-4, rn), Math.max(1e-4, L * .5), Math.max(1e-4, rn));
    P.Nucleo.position.copy(dir).multiplyScalar(.02 * sai * (1 - some));
    // dor no nervo
    U.uDor.value = ss(1.7, 2.1, p) * (1 - ss(4.1, 4.7, p));
    fantasma.opacity = .16 * ss(1.6, 2.0, p) * (1 - ss(2.4, 2.6, p));
    for (const n of ['QuadrilE', 'QuadrilD']) P[n].visible = fantasma.opacity > .002;
    // inflamação e células
    const inf = ss(2.95, 3.35, p) * (1 - ss(4.1, 4.6, p));
    brilho.material.opacity = inf * (.55 + (reduz ? 0 : .15 * Math.sin(t * 2.4)));
    brilho.visible = inf > .01;
    const vem = p, vai = ss(4.42, 4.68, p);
    celMat.opacity = .8 * ss(2.72, 2.95, p) * (1 - vai); nucCel.opacity = celMat.opacity * 1.1;
    for (const c of cels) {
      const d = c.userData, ch = ss(2.72 + d.d, 3.18 + d.d, vem);
      c.position.lerpVectors(d.longe, d.alvo, ch);
      if (vai > 0) c.position.lerp(d.longe, vai);
      if (!reduz) { c.position.y += .006 * Math.sin(t * 1.6 + d.f); c.rotation.set(t * .3 + d.f, t * .22 + d.f * .5, 0); }
      const pulsa = reduz ? 1 : 1 + .06 * Math.sin(t * 2.1 + d.f);
      c.scale.setScalar(d.r * ch * pulsa * (1 - .4 * ss(4.1, 4.6, p)));
      c.visible = celMat.opacity > .01 && ch > .01;
    }
    // músculos e carga progressiva
    const mus = ss(4.9, 5.2, p);
    musculo.opacity = mus; musculo.depthWrite = mus > .5;
    P.MultifidoE.visible = P.MultifidoD.visible = mus > .01;
    const forca = ss(5.0, 5.6, p);
    const ciclo = reduz ? .5 : Math.pow(.5 + .5 * Math.sin(t * (1.6 + forca * .8)), 3);
    musculo.emissiveIntensity = mus * (.08 + forca * .5 * ciclo) * (1 - .6 * ss(5.9, 6.4, p));
    const enc = 1 - forca * .018 * ciclo;
    P.MultifidoE.scale.set(1, enc, 1); P.MultifidoD.scale.set(1, enc, 1);
    camera(p, t);
    R.render(S, cam);
    // etiquetas
    // etiqueta só com a câmera parada (ela fica parada na 1ª metade de cada fase)
    const fr = p - Math.floor(p), faseCam = fr < .5 ? Math.floor(p) : fr > .97 ? Math.floor(p) + 1 : -1;
    const ocup = []; // etiquetas já postas neste quadro: a próxima não pode encostar nelas
    for (const e of ETQ) {
      const on = e.fs.includes(faseCam) && !(faseCam === 1 && p < 1.2);
      tmp.copy(e.p).project(cam);
      const x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H;
      let esq = e.lado ? e.lado === 'e' : x > W * .62;
      const dentro = tmp.z < 1 && x > 8 && x < W - 8 && y > 8 && y < H - 8;
      // não deixa a etiqueta sair da tela: troca de lado e, se não couber nos dois, encosta na borda
      if (esq && x - e.w + 6 < 4 && x + e.w - 6 <= W - 4) esq = false;
      else if (!esq && x + e.w - 6 > W - 4 && x - e.w + 6 >= 4) esq = true;
      const esqX = Math.max(4, Math.min(W - e.w - 4, esq ? x - e.w + 6 : x - 6));
      let topo = y - 11;
      if (on && dentro) {
        for (let k = 0; k < 6; k++) {
          const bate = ocup.find(o => esqX < o.x1 + 4 && esqX + e.w > o.x0 - 4 && topo < o.y1 + 4 && topo + e.h > o.y0 - 4);
          if (!bate) break;
          topo = topo + e.h / 2 < (bate.y0 + bate.y1) / 2 ? bate.y0 - e.h - 5 : bate.y1 + 5;
        }
        ocup.push({ x0: esqX, x1: esqX + e.w, y0: topo, y1: topo + e.h });
      }
      e.el.classList.toggle('esq', esq);
      e.el.style.transform = `translate(${Math.round(esqX)}px,${Math.round(topo)}px)`;
      e.el.classList.toggle('on', on && dentro);
    }
    vista.classList.toggle('on', faseCam >= 1 && faseCam <= 4 && fora > .9);
  }
  function loop() {
    if (!vis) return;
    quadro((performance.now() - t0) / 1000);
    requestAnimationFrame(loop);
  }
  tela.classList.add('ok');
  secao.classList.add('com3d');
  loop();
}
