// Cenas 3D das lojas: peça girando (lançamento e página do produto) e o salão com palco.
// A composição do salão (palco redondo, halo e peça revelada pela luz) parte do conceito "Rotunda", da uberdesigner.
import { THREE, criarPeca, estudio, criarRenderer, repintar, passoRepintura, estampar } from './roupas.js';

function estampaSol() { const q = document.createElement('canvas'); q.width = q.height = 1024; const d = q.getContext('2d'); d.fillStyle = '#e4152b'; d.beginPath(); d.arc(512, 430, 300, 0, 7); d.fill(); d.fillStyle = '#2b4bf2'; for (let i = 0; i < 5; i++) d.fillRect(212, 450 + i * 62, 600, 14 + i * 9); return q; }
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function laco(el, passo) { // só desenha quando visível
  let raf = 0, vis = false, ant = 0; const f = t => { raf = 0; if (!vis) return; const dt = Math.min((t - ant) / 1000, .05) || .016; ant = t; if (passo(dt, t) !== false) raf = requestAnimationFrame(f); };
  const acorda = () => { if (!raf && vis) { ant = performance.now(); raf = requestAnimationFrame(f); } };
  const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; vis ? acorda() : (cancelAnimationFrame(raf), raf = 0); }); io.observe(el);
  return { acorda, fim() { vis = false; cancelAnimationFrame(raf); io.disconnect(); } };
}
function arrastar(cv, aoGirar) {
  let a = null; cv.addEventListener('pointerdown', e => { a = { x: e.clientX, t: performance.now() }; cv.setPointerCapture(e.pointerId); cv.classList.add('pega'); });
  cv.addEventListener('pointermove', e => { if (!a) return; const n = performance.now(); aoGirar(e.clientX - a.x, Math.max(8, n - a.t), true); a = { x: e.clientX, t: n }; });
  const s = () => { if (a) { a = null; cv.classList.remove('pega'); aoGirar(0, 0, false); } }; cv.addEventListener('pointerup', s); cv.addEventListener('pointercancel', s);
  cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Peça em 3D. Arraste ou use as setas para girar.');
  cv.addEventListener('keydown', e => { const d = { ArrowLeft: -40, ArrowRight: 40 }[e.key]; if (d) { e.preventDefault(); aoGirar(d, 60, true); aoGirar(0, 0, false); } });
}

export async function montarGiro(el, { peca, cor, cores, estampa, parado, perto = .94 }) {
  const cv = document.createElement('canvas'), r = criarRenderer(cv, { dpr: 2 }); const cena = new THREE.Scene(); cena.environment = estudio(r, { ambiente: 1.1 }); cena.environmentIntensity = .75;
  const cam = new THREE.PerspectiveCamera(18, 1, .1, 60); const l = new THREE.DirectionalLight('#fff8f2', 2.5); l.position.set(-3.5, 4, 7); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -1.6, right: 1.6, top: 1.8, bottom: -1.8 }); l.shadow.bias = -.0005; l.shadow.normalBias = .014; l.shadow.radius = 4; cena.add(l); const l2 = new THREE.DirectionalLight('#dfe6ff', 1.1); l2.position.set(5, 2, -3); cena.add(l2);
  const m = await criarPeca(peca, cor); if (estampa) estampar(m, estampaSol()); const b = m.geometry.boundingBox, c = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()); m.position.set(0, -c.y, 0); const g = new THREE.Group(); g.add(m); cena.add(g);
  let ang = -.45, v = parado ? 0 : .35, pega = false, inc = 0, mx = 0, sujo = 4, troca = 0, k = 0;
  const larg = Math.hypot(t.x, t.z) * .5 + t.x * .5;
  function medir() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; const n = Math.max(t.y * 1.12, larg * 1.08 / cam.aspect) / perto; cam.position.z = n / (2 * Math.tan(9 * Math.PI / 180)); cam.updateProjectionMatrix(); sujo = 3; }
  const L = laco(el, (dt, tt) => {
    if (!pega) { v += ((parado ? 0 : .35) - v) * dt * 1.4; ang += v * dt; } inc += (mx * .12 - inc) * dt * 5; g.rotation.set(inc, ang, 0); if (!parado) g.position.y = Math.sin(tt / 1300) * .018;
    if (cores?.length > 1 && !parado) { troca += dt; if (troca > 6) { troca = 0; k = (k + 1) % cores.length; repintar(m, cores[k], 1.5); } }
    const p = passoRepintura(m, dt); r.render(cena, cam); if (sujo > 0) sujo--; return !parado || p || pega || sujo > 0 || Math.abs(v) > .01;
  });
  arrastar(cv, (dx, ms, on) => { pega = on; if (on) { const d = dx / el.clientWidth * 5; ang += d; v = Math.max(-7, Math.min(7, d / (ms / 1000))); } L.acorda(); });
  cv.addEventListener('pointermove', e => { const q = cv.getBoundingClientRect(); mx = (e.clientY - q.top) / q.height * 2 - 1; });
  const ro = new ResizeObserver(() => { medir(); L.acorda(); }); ro.observe(el); medir(); el.append(cv); el.classList.add('tem3d'); L.acorda();
  return { cor(h) { cores = null; repintar(m, h); L.acorda(); }, destruir() { L.fim(); ro.disconnect(); r.dispose(); r.forceContextLoss(); cv.remove(); el.classList.remove('tem3d'); } };
}

export async function montarPalco(el, { lista, fonte, escuro, pal, parado, aoTrocar }) {
  const cv = document.createElement('canvas'), r = criarRenderer(cv, { alpha: false, dpr: 1.75 }); const cel = el.clientWidth < 700;
  const cena = new THREE.Scene(); const fundo = new THREE.Color(escuro ? '#120c0a' : '#e9ded3'); cena.background = fundo; cena.fog = new THREE.Fog(fundo, 7, 17); cena.environment = estudio(r, { ambiente: escuro ? .75 : 1.15, fundo: escuro ? '#5b4a42' : '#b3a79e' });
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 60);
  // salão: arcos em volta do palco
  const parede = new THREE.MeshStandardMaterial({ color: escuro ? '#6a5146' : '#f4ebe2', roughness: .95 }), N = 12, RA = 5.4, W = 2 * RA * Math.tan(Math.PI / N);
  const f = new THREE.Shape(); f.moveTo(-W / 2, 0); f.lineTo(W / 2, 0); f.lineTo(W / 2, 5.2); f.lineTo(-W / 2, 5.2); const v = new THREE.Path(), aw = W * .33; v.moveTo(-aw, 0.001); v.lineTo(-aw, 2.5); v.absarc(0, 2.5, aw, Math.PI, 0, true); v.lineTo(aw, .001); f.holes.push(v);
  const ge = new THREE.ExtrudeGeometry(f, { depth: .75, bevelEnabled: false, curveSegments: 28 }), arcos = new THREE.InstancedMesh(ge, parede, N), o = new THREE.Object3D();
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; o.position.set(Math.sin(a) * RA, 0, Math.cos(a) * RA); o.rotation.y = a; o.updateMatrix(); arcos.setMatrixAt(i, o.matrix); } arcos.receiveShadow = true; cena.add(arcos);
  // brilho quente atrás dos arcos
  const gr = document.createElement('canvas'); gr.width = 8; gr.height = 256; const gx = gr.getContext('2d'), lg = gx.createLinearGradient(0, 256, 0, 0); (escuro ? [['#c9703a', 0], ['#7a3517', .3], ['#1f100a', .85]] : [['#ffffff', 0], ['#ffe9d2', .4], ['#eacdb0', 1]]).forEach(([c, s]) => lg.addColorStop(s, c)); gx.fillStyle = lg; gx.fillRect(0, 0, 8, 256);
  const tg = new THREE.CanvasTexture(gr); tg.colorSpace = THREE.SRGBColorSpace; const fora = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 5.2, 60, 1, true), new THREE.MeshBasicMaterial({ map: tg, side: THREE.BackSide, fog: false })); fora.position.y = 2.6; cena.add(fora);
  // piso espelhado: a peça é repetida de cabeça para baixo sob um piso translúcido
  const piso = new THREE.Mesh(new THREE.CircleGeometry(12, 72), new THREE.MeshStandardMaterial({ color: escuro ? '#1c1310' : '#efe5db', roughness: .5, metalness: .1, transparent: true, opacity: escuro ? .84 : .9 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; cena.add(piso);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.36, .1, 96), new THREE.MeshStandardMaterial({ color: escuro ? '#3a2a23' : '#fffaf5', roughness: .4, metalness: .15 })); disco.position.y = .05; disco.receiveShadow = true; disco.castShadow = true; cena.add(disco);
  // halo
  class Volta extends THREE.Curve { getPoint(t, p = new THREE.Vector3()) { const a = t * Math.PI * 2 + Math.PI; return p.set(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55); } }
  const hg = new THREE.TubeGeometry(new Volta(), 160, .032, 10, false), halo = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff3e4').multiplyScalar(1.5), fog: false })), ha = new THREE.Mesh(new THREE.TubeGeometry(new Volta(), 100, .026, 8, false), new THREE.MeshStandardMaterial({ color: '#3b322e', roughness: .5 })); halo.position.y = ha.position.y = 3.02; cena.add(halo, ha); const total = hg.index.count;
  const chave = new THREE.SpotLight('#fff4e8', 0, 14, .62, .7, 1.2); chave.position.set(-1.3, 5, 3.4); chave.target.position.set(0, 1.1, 0); chave.castShadow = true; chave.shadow.mapSize.set(1024, 1024); chave.shadow.bias = -.0006; chave.shadow.normalBias = .02; chave.shadow.radius = 5; cena.add(chave, chave.target);
  const topo = new THREE.PointLight('#ffedd9', 0, 9, 1.4); topo.position.set(0, 2.9, 0); cena.add(topo);
  const rim1 = new THREE.DirectionalLight('#ffb985', 1.6), rim2 = new THREE.DirectionalLight('#ffd9bd', 1.1); rim1.position.set(5, 3, -4); rim2.position.set(-5, 2, -4); cena.add(rim1, rim2);
  // nome da peça escrito no salão
  const lc = document.createElement('canvas'); lc.width = 2048; lc.height = 512; const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.65), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, fog: false, opacity: 0 })); letreiro.position.set(0, 2.1, -2.3); cena.add(letreiro);
  const escrever = n => { const d = lc.getContext('2d'); d.clearRect(0, 0, 2048, 512); let s = 330; d.textAlign = 'center'; d.textBaseline = 'middle'; do { s -= 8; d.font = `700 ${s}px ${fonte}`; } while (d.measureText(n).width > 2000 && s > 60); d.fillStyle = escuro ? '#ffe9d8' : '#4a3426'; d.fillText(n, 1024, 256); lt.needsUpdate = true; };
  const palco = new THREE.Group(), espelho = new THREE.Group(); espelho.scale.y = -1; cena.add(palco, espelho);
  let ind = 0, atual = null, reflexo = null, ang = .35, vg = 0, pega = false, t = 0, viagem = null, fase = 0, paradoT = 0, sujo = 4, orb = 0;
  async function por(i) {
    const p = lista[i], m = await criarPeca(p.peca, p.cores[0].hex); if (p.estampa) estampar(m, estampaSol()); const b = m.geometry.boundingBox, h = b.max.y - b.min.y, e = Math.min(1.12, 2.15 / h, 1.75 / (b.max.x - b.min.x) * 1.15); m.scale.setScalar(e); m.position.y = -b.min.y * e + .1 + Math.max(.12, (2.5 - h * e) * .42);
    const q = new THREE.Mesh(m.geometry, m.material); q.scale.copy(m.scale); q.position.copy(m.position); if (atual) { palco.remove(atual); espelho.remove(reflexo); atual.material.dispose(); } palco.add(m); espelho.add(q); atual = m; reflexo = q; escrever(p.nome); aoTrocar?.(p);
  }
  function medir() { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < .8 ? 44 : cam.aspect < 1.2 ? 36 : 30; cam.updateProjectionMatrix(); sujo = 3; }
  const L = laco(el, dt => {
    t += dt; fase = Math.min(1, fase + dt / (parado ? .01 : 1.7)); const luz = suave(.12, 1, fase); let apaga = 1;
    if (viagem) { viagem.t += dt / (parado ? .02 : 2.3); const k = Math.min(1, viagem.t); orb = viagem.d * suave(0, 1, k) * Math.PI * 2; apaga = Math.abs(k - .5) < .2 ? 0 : suave(.2, .5, Math.abs(k - .5)); if (k >= .5 && !viagem.feito) { viagem.feito = 1; por(ind).then(() => ang = .35); } if (k >= 1) { viagem = null; orb = 0; } }
    const li = luz * apaga; chave.intensity = li * (escuro ? 40 : 34); topo.intensity = li * (escuro ? 4 : 2); cena.environmentIntensity = (escuro ? .1 : .4) + li * (escuro ? .5 : .3); hg.setDrawRange(0, Math.round(total * Math.min(1, luz * 1.05) * (apaga > .05 ? 1 : 0) / 60) * 60); letreiro.material.opacity = li * (escuro ? .9 : .82);
    if (!pega) { vg *= Math.exp(-dt * 1.6); ang += vg * dt; paradoT += dt; if (paradoT > 2.5 && !parado) vg += (.28 - vg) * dt; }
    palco.rotation.y = espelho.rotation.y = ang; disco.rotation.y = ang;
    const d = cel ? 6.9 : 6.9, zoom = 1 - .16 * (1 - suave(0, 1, fase)), a = orb + (parado ? 0 : Math.sin(t / 5) * .05); const raio = d * zoom * (viagem ? 1 - .24 * Math.sin(Math.min(1, viagem.t) * Math.PI) : 1);
    cam.position.set(Math.sin(a) * raio, 1.55, Math.cos(a) * raio); cam.lookAt(0, cam.aspect < 1 ? 1.12 : 1.52, 0); letreiro.rotation.y = a; letreiro.position.set(-Math.sin(a) * 2.3, cam.aspect < 1 ? 2.75 : 2.2, -Math.cos(a) * 2.3); letreiro.scale.setScalar(cam.aspect < 1 ? Math.max(.42, cam.aspect * .8) : 1);
    const p = atual && passoRepintura(atual, dt); r.render(cena, cam); if (sujo > 0) sujo--; return !parado || p || pega || viagem || fase < 1 || sujo > 0 || Math.abs(vg) > .01;
  });
  arrastar(cv, (dx, ms, on) => { pega = on; paradoT = 0; if (on) { const d = dx / el.clientWidth * 6; ang += d; vg = Math.max(-8, Math.min(8, d / (ms / 1000))); } L.acorda(); });
  await document.fonts.load(`700 100px ${fonte}`).catch(() => { }); await por(0); const ro = new ResizeObserver(() => { medir(); L.acorda(); }); ro.observe(el); medir(); el.prepend(cv); el.classList.add('tem3d'); L.acorda();
  return { cor(i) { if (atual) repintar(atual, lista[ind].cores[i].hex, 1.3); L.acorda(); }, ir(d) { if (viagem) return; ind = (ind + d + lista.length) % lista.length; viagem = { t: 0, d }; L.acorda(); }, destruir() { L.fim(); ro.disconnect(); r.dispose(); r.forceContextLoss(); cv.remove(); el.classList.remove('tem3d'); } };
}
