// Peças em 3D: carrega as malhas, monta o tecido e o estúdio de luz.
// Este arquivo só é baixado quando a tela usa 3D ao vivo.
import * as THREE from 'three';

const cache = new Map();
export function carregarPeca(nome) {
  if (!cache.has(nome)) cache.set(nome, (async () => {
    const r = await fetch(`/pecas/${nome}.json`);
    if (!r.ok) throw new Error(`Peça 3D não encontrada: ${nome}`);
    const [t] = await r.json(), buf = Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer, dv = new DataView(buf);
    const nv = dv.getUint32(0, true), ni = dv.getUint32(4, true);
    const a = [0, 1, 2].map(i => dv.getFloat32(8 + i * 4, true)), b = [0, 1, 2].map(i => dv.getFloat32(20 + i * 4, true));
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), ao = new Float32Array(nv);
    for (let v = 0, o = 32; v < nv; v++, o += 12) {
      for (let i = 0; i < 3; i++) {
        pos[v * 3 + i] = a[i] + (b[i] - a[i]) * dv.getUint16(o + i * 2, true) / 65535;
        nor[v * 3 + i] = dv.getInt8(o + 6 + i) / 127;
      }
      ao[v] = dv.getUint8(o + 9) / 255;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aAo', new THREE.BufferAttribute(ao, 1));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(32 + nv * 12, 32 + nv * 12 + ni * 2)), 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  })());
  return cache.get(nome);
}

// Área do peito (centro x,y e largura,altura) onde a estampa é projetada
export const AREA = {
  camiseta: [0, .15, .7, .7], moletom: [0, .02, .56, .56], regata: [0, .14, .42, .3], jaqueta: [.2, .3, .2, .2],
  bolsa: [0, -.06, .56, .56], vestido: [0, -.5, .4, .4], saia: [0, -.4, .4, .4], calca: [.2, -.6, .2, .2], bermuda: [.2, -.2, .2, .2],
};

let vazio;
export function tecido(cor, { peca = 'camiseta', brilho = .5, aspereza = .82, trama = 1 } = {}) {
  vazio ||= (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; })();
  const c = new THREE.Color(cor);
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: aspereza, metalness: 0, sheen: brilho, sheenRoughness: .55, sheenColor: c.clone().lerp(new THREE.Color('#fff'), .35), side: THREE.FrontSide, envMapIntensity: 1 });
  const u = { uCor: { value: c.clone() }, uNova: { value: c.clone() }, uVarre: { value: -9 }, uEst: { value: vazio }, uArea: { value: new THREE.Vector4(...(AREA[peca] || AREA.camiseta)) }, uTrama: { value: trama } };
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAo;varying float vAo;varying vec3 vOp;varying vec3 vOn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo=aAo;vOp=position;vOn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vAo;varying vec3 vOp;varying vec3 vOn;uniform vec3 uCor,uNova;uniform float uVarre,uTrama;uniform sampler2D uEst;uniform vec4 uArea;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float frente=smoothstep(-.03,.03,vOp.y-uVarre+.05*sin(vOp.x*9.)+.03*sin(vOp.z*17.+vOp.x*4.));
        vec3 tc=mix(uNova,uCor,frente);
        vec2 eu=(vOp.xy-uArea.xy)/uArea.zw+.5;
        if(vOn.z>.15&&vOp.z>0.&&eu.x>0.&&eu.x<1.&&eu.y>0.&&eu.y<1.){vec4 e=texture2D(uEst,eu);tc=mix(tc,e.rgb/max(e.a,.001),e.a*.96);}
        vec2 tu=abs(vOn.z)>.5?vOp.xy:vOp.zy;vec2 fw=fwidth(tu*150.);float vis=uTrama*(1.-smoothstep(.18,.6,max(fw.x,fw.y)));
        vec2 on=tu*942.;tc*=1.+vis*.07*sin(on.x)*sin(on.y);
        float ao=mix(.16,1.,vAo);
        diffuseColor.rgb*=tc*mix(.55,1.,ao);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(normal+vis*.10*vec3(cos(on.x)*sin(on.y),sin(on.x)*cos(on.y),0.));`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao*ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(.45,1.,ao);
        #ifdef USE_SHEEN
        sheenSpecularIndirect*=ao*ao;
        #endif`);
  };
  return m;
}

export async function criarPeca(nome, cor, op = {}) {
  const g = await carregarPeca(nome);
  const m = new THREE.Mesh(g, tecido(cor, { peca: nome, ...op }));
  m.castShadow = true; m.receiveShadow = true; m.userData.peca = nome;
  return m;
}

// Troca de cor com uma frente que varre a peça de baixo para cima
export function repintar(mesh, cor, tempo = 1.1) {
  const u = mesh.material.userData.u, bb = mesh.geometry.boundingBox;
  if (mesh.userData.varrendo) { u.uCor.value.copy(u.uNova.value); }
  u.uNova.value.set(cor); u.uVarre.value = bb.min.y - .15;
  mesh.userData.varrendo = { t: 0, tempo, de: bb.min.y - .15, ate: bb.max.y + .15, cor };
}
export function passoRepintura(mesh, dt) {
  const v = mesh.userData.varrendo; if (!v) return false;
  v.t += dt / v.tempo; const u = mesh.material.userData.u, k = Math.min(v.t, 1), e = k * k * (3 - 2 * k);
  u.uVarre.value = v.de + (v.ate - v.de) * e;
  if (k >= 1) { u.uCor.value.copy(u.uNova.value); u.uVarre.value = -9; mesh.material.sheenColor.set(v.cor).lerp(new THREE.Color('#fff'), .35); mesh.userData.varrendo = null; }
  return true;
}
export function estampar(mesh, canvas) {
  const u = mesh.material.userData.u; const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true;
  if (u.uEst.value !== vazio) u.uEst.value.dispose(); u.uEst.value = t;
}

// Estampa enviada pela loja: cabe inteira na área do peito
export async function carregarEstampa(url) {
  const i = new Image(); i.src = url.replace(/^https?:\/\/[^/]+(?=\/lojas\/)/, '/imagens'); await i.decode();
  const c = document.createElement('canvas'), k = 1024 / Math.max(i.naturalWidth, i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; c.width = c.height = 1024;
  c.getContext('2d').drawImage(i, (1024 - w) / 2, (1024 - h) / 2, w, h); return c;
}

// Luz de estúdio feita com painéis, sem baixar HDRI
export function estudio(renderer, { ambiente = 1, fundo = '#8c8488', quente = '#fff1e6', frio = '#e8efff' } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(fundo).multiplyScalar(.55 * ambiente);
  const painel = (cor, f, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(f), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  painel(quente, 9 * ambiente, 5, 6, -6, 4, 4); painel(frio, 4 * ambiente, 3, 7, 7, 1, 1); painel('#fff', 5 * ambiente, 7, 3, 0, 8, 0); painel('#fff', 2.2 * ambiente, 3, 5, 3, 2, -8); painel('#fff', 2.2 * ambiente, 3, 5, -4, 1, -8);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .035).texture; p.dispose();
  s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return t;
}
export function criarRenderer(canvas, { alpha = true, sombras = true, dpr = 2 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, dpr)); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = sombras; r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
