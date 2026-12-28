// Arara 3D da abertura: peças penduradas que balançam, com o nome da loja estampado.
import * as THREE from 'three';
import { criarPeca, estudio, criarRenderer, estampar, repintar, passoRepintura } from './roupas';

const PENDURA = { camiseta: [.66, 1], regata: [.68, 1], moletom: [1.06, 0], jaqueta: [.76, 0], vestido: [.72, 1], saia: [.36, 2], calca: [.6, 2], bermuda: [.6, 2], bolsa: [.77, 0] };
const metal = () => new THREE.MeshStandardMaterial({ color: '#f3eef0', metalness: 1, roughness: .16 });

export function cabide(nome, mat) {
  const [topo, tipo] = PENDURA[nome], g = new THREE.Group();
  const tubo = (pts, r = .012) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, r, 8), mat); m.castShadow = true; g.add(m); };
  const H = .30; // distância do trilho ao topo
  tubo([[.0, -H, 0], [0, -.12, 0], [.045, -.05, 0], [.05, .015, 0], [0, .052, 0], [-.045, .02, 0], [-.045, -.015, 0]]);
  if (tipo === 1) tubo([[-.33, -H - .16, 0], [-.18, -H - .07, 0], [0, -H, 0], [.18, -H - .07, 0], [.33, -H - .16, 0]], .014);
  if (tipo === 2) { tubo([[-.26, -H, 0], [0, -H, 0], [.26, -H, 0]], .011); for (const x of [-.2, .2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(.055, .11, .05), mat); c.position.set(x, -H - .035, .0); c.castShadow = true; g.add(c); } }
  return { grupo: g, desce: topo + H };
}

const SOBRA = 90;
export async function montarArara(el, { nome = '', pecas, aoClicar, parado = false } = {}) {
  const canvas = document.createElement('canvas'); el.append(canvas);
  const r = criarRenderer(canvas, { dpr: innerWidth < 700 ? 1.75 : 2 });
  const cena = new THREE.Scene(); cena.environment = estudio(r, { ambiente: 1.05 }); cena.environmentIntensity = .62;
  const cam = new THREE.PerspectiveCamera(20, 1, .1, 80);
  const luz = new THREE.DirectionalLight('#fff8f4', 3.1); luz.position.set(-3.4, 4.2, 7); luz.castShadow = true;
  luz.shadow.mapSize.set(innerWidth < 700 ? 1024 : 2048, innerWidth < 700 ? 1024 : 2048); luz.shadow.radius = 5; luz.shadow.bias = -.0005; luz.shadow.normalBias = .014;
  cena.add(luz, luz.target);
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.ShadowMaterial({ color: '#8d0f3c', opacity: .3 })); parede.position.z = -.95; parede.receiveShadow = true; cena.add(parede);
  const m = metal();
  const trilho = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, 60, 20), m); trilho.rotation.z = Math.PI / 2; trilho.castShadow = true; cena.add(trilho);
  const PASSO = 1.36, itens = [];
  const carregadas = await Promise.all(pecas.map(p => criarPeca(p.peca, p.cor, { brilho: p.brilho ?? .55 })));
  carregadas.forEach((mesh, i) => {
    const cab = cabide(pecas[i].peca, m), g = new THREE.Group(); mesh.position.y = -cab.desce; g.add(cab.grupo, mesh); cena.add(g);
    itens.push({ g, mesh, i, base: pecas[i].giro ?? -.3, ang: 0, va: 0, gy: 0, vy: 0, corI: 0, ...pecas[i] });
  });
  const total = itens.length * PASSO;
  let vista = 3, x = 0, vx = 0, ax = 0, arrasta = null, vis = true, raf = 0, ant = 0, largura = 1, altura = 1, px = 0, mexeu = 0, sujo = 3;

  const est = document.createElement('canvas'); est.width = est.height = 1024;
  function nomear(txt) {
    const c = est.getContext('2d'); 
    for (const it of itens) if (it.estampa) {
      const k = document.createElement('canvas'); k.width = k.height = 1024; const d = k.getContext('2d');
      d.fillStyle = it.estampa; d.textAlign = 'center'; d.textBaseline = 'middle';
      const t = (txt || 'sua loja').slice(0, 22), pal = t.length > 9 && t.includes(' ') ? t.split(' ') : [t]; const linhas = pal.length > 3 ? [pal.slice(0, 2).join(' '), pal.slice(2).join(' ')] : pal;
      const f = s => `900 ${s}px "Anybody Largo", Anybody, sans-serif`; let s = 400;
      do { s -= 6; d.font = f(s); } while (s > 40 && (Math.max(...linhas.map(l => d.measureText(l).width)) > 980 || s * linhas.length > 860));
      linhas.forEach((l, j) => d.fillText(l, 512, 512 + (j - (linhas.length - 1) / 2) * s * .92));
      estampar(it.mesh, k);
    }
    sujo = 3;
  }
  function medir() {
    largura = el.clientWidth; altura = el.clientHeight; if (!largura || !altura) return;
    r.setSize(largura, altura, false); cam.aspect = largura / altura;
    const alt = 2.62 * altura / Math.max(120, altura - SOBRA); // a faixa extra embaixo só recebe sombra
    const z = alt / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.position.set(0, -alt / 2 + .16, z); cam.lookAt(0, -alt / 2 + .16, 0); cam.updateProjectionMatrix();
    vista = alt * cam.aspect; const meia = vista / 2 + 1; Object.assign(luz.shadow.camera, { left: -meia, right: meia, top: 3, bottom: -3.2, near: 1, far: 20 }); luz.target.position.set(0, -1.1, 0); luz.shadow.camera.updateProjectionMatrix(); sujo = 3;
  }
  function quadro(t) {
    raf = 0; if (!vis) return; const dt = Math.min((t - ant) / 1000, .04) || .016; ant = t;
    if (!arrasta) { const alvo = parado ? 0 : -.09; ax = (alvo - vx) * 2.2; vx += ax * dt; x += vx * dt; }
    let vivo = !parado || arrasta || sujo > 0 || Math.abs(vx) > .002;
    for (const it of itens) {
      const pos = ((it.i * PASSO + x + total / 2) % total + total) % total - total / 2; it.g.position.x = pos;
      const f = -ax * .055; it.va += (-28 * it.ang - 2.1 * it.va + f * 28) * dt; it.ang += it.va * dt; it.ang = Math.max(-.5, Math.min(.5, it.ang));
      const perto = Math.exp(-((pos - px) ** 2) * 1.6) * mexeu; const alvo = it.base + perto * .5 * Math.sign(pos - px || 1) * -1 + (parado ? 0 : Math.sin(t / 1700 + it.i * 1.7) * .045);
      it.vy += ((alvo - it.gy) * 16 - it.vy * 3.4 + vx * .25) * dt; it.gy += it.vy * dt;
      it.g.rotation.set(0, it.gy, it.ang); if (passoRepintura(it.mesh, dt)) vivo = true; if (Math.abs(it.va) > .003 || Math.abs(it.vy) > .003) vivo = true;
    }
    mexeu *= .985; if (sujo > 0) sujo--;
    r.render(cena, cam); if (vivo) raf = requestAnimationFrame(quadro);
  }
  const acorda = () => { if (!raf && vis) { ant = performance.now(); raf = requestAnimationFrame(quadro); } };
  const mundo = e => { const b = canvas.getBoundingClientRect(); return ((e.clientX - b.left) / b.width - .5) * vista; };
  canvas.addEventListener('pointerdown', e => { arrasta = { x: e.clientX, ini: e.clientX, t: performance.now() }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('pega'); acorda(); });
  canvas.addEventListener('pointermove', e => {
    px = mundo(e); mexeu = 1;
    if (arrasta) { const n = performance.now(), dt = Math.max((n - arrasta.t) / 1000, .008), d = (e.clientX - arrasta.x) / largura * vista; const v = d / dt; ax = (v - vx) / dt * .06; vx = vx * .5 + v * .5; x += d; arrasta.x = e.clientX; arrasta.t = n; } acorda();
  });
  const solta = e => {
    if (!arrasta) return; const clique = Math.abs(e.clientX - arrasta.ini) < 6; arrasta = null; canvas.classList.remove('pega'); vx = Math.max(-5, Math.min(5, vx));
    if (clique) { const b = canvas.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam);
      const hit = rc.intersectObjects(itens.map(i => i.mesh))[0]; if (hit) { const it = itens.find(i => i.mesh === hit.object); it.corI++; const lista = it.cores || []; if (lista.length) repintar(it.mesh, lista[it.corI % lista.length]); it.va += .9; it.vy += 2.2; aoClicar?.(it); } } acorda();
  };
  canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);
  const ro = new ResizeObserver(() => { medir(); acorda(); }); ro.observe(el);
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting && !document.hidden; vis ? acorda() : cancelAnimationFrame(raf), vis || (raf = 0); }); io.observe(el);
  medir(); await document.fonts.load('900 100px "Anybody Largo"').catch(() => {}); nomear(nome); acorda();
  return { nomear: t => { nomear(t); acorda(); }, empurrar: v => { vx += v; acorda(); }, destruir() { cancelAnimationFrame(raf); vis = false; ro.disconnect(); io.disconnect(); r.dispose(); canvas.remove(); }, r, cena, cam };
}
