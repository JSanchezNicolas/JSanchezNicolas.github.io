/** Globo 3D con Three.js: Tierra con el día y la noche reales, relieve, luces de ciudades y pagos en vuelo. */
import * as THREE from "three";
import { gsap } from "gsap";

const RAD = Math.PI / 180;
const { sin, cos, min, max, PI } = Math;
const suave = (t: number) => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
const vec = (lon: number, lat: number) => new THREE.Vector3(cos(lat * RAD) * cos(lon * RAD), cos(lat * RAD) * sin(lon * RAD), sin(lat * RAD));
const hora = (zona: string) => new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: zona }).format(new Date());

/** Dirección del Sol en este instante. */
function sol() {
  const d = Date.now() / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
  const l = (q + 1.915 * sin(g) + 0.02 * sin(2 * g)) * RAD, e = 23.439 * RAD;
  const ra = Math.atan2(cos(e) * sin(l), cos(l)) / RAD, dec = Math.asin(sin(e) * sin(l)) / RAD;
  return vec(ra - (18.697374558 + 24.06570982441908 * d) * 15, dec);
}

const TIERRA = /* glsl */ `
uniform sampler2D uTierra, uLuces, uRelieve; uniform vec3 uSol; uniform float uPx;
varying vec3 vP;
float alto(vec2 uv){ return texture2D(uRelieve, uv).r; }
void main(){
  vec3 w = normalize(vP), v = normalize(cameraPosition - vP);
  vec2 uv = vec2(atan(w.y, w.x) / 6.2831853 + .5, asin(clamp(w.z, -1., 1.)) / 3.14159265 + .5);
  float k = clamp(uPx, .06, .4);
  float t = smoothstep(.5 - k * .5, .5 + k * .5, texture2D(uTierra, uv).r);

  // relieve: la normal se inclina según la pendiente del terreno
  vec3 este = normalize(vec3(-w.y, w.x, 1e-4)), norte = cross(w, este);
  vec2 e = vec2(1. / 2048., 1. / 1024.);
  float dx = alto(uv + vec2(e.x, 0.)) - alto(uv - vec2(e.x, 0.));
  float dy = alto(uv + vec2(0., e.y)) - alto(uv - vec2(0., e.y));
  vec3 n = normalize(w - (este * dx + norte * dy) * 2.6 * t);

  float d = dot(w, uSol), dia = smoothstep(-.10, .22, d);
  float lam = .50 + .55 * clamp(dot(n, uSol), 0., 1.);
  vec3 mar = mix(vec3(.055, .20, .66), vec3(.10, .36, .90), clamp(d, 0., 1.));
  // luz lateral fija para que el relieve se note también a mediodía
  float ladera = dot(n - w, normalize(este * -.7 + norte * .7));
  vec3 tierra = vec3(.90, .94, 1.) * lam * (1. + ladera * 1.1);
  vec3 cd = mix(mar, tierra, t);
  vec3 h = normalize(uSol + v);
  cd += (1. - t) * (pow(max(dot(w, h), 0.), 160.) * .30 + pow(max(dot(w, h), 0.), 22.) * .10) * vec3(.8, .9, 1.);

  float lu = texture2D(uLuces, uv).r;
  vec3 cn = mix(vec3(.020, .045, .16), vec3(.062, .115, .33) * (1. + ladera * 1.5), t);
  cn += lu * mix(vec3(1., .50, .14), vec3(1., .84, .52), lu * lu) * .95;

  vec3 col = mix(cn, cd, dia);
  float ocaso = (d - .03) / .09;
  col += exp(-ocaso * ocaso) * vec3(.34, .13, .05) * (.35 + .4 * t);
  float borde = pow(1. - max(dot(w, v), 0.), 3.);
  float luz = smoothstep(-.55, .75, d);
  col += borde * mix(vec3(.10, .22, .70), vec3(.45, .68, 1.), luz) * (.35 + .75 * luz);
  gl_FragColor = vec4(col, 1.);
}`;

const HALO = /* glsl */ `
uniform vec3 uSol; varying vec3 vP;
void main(){
  vec3 rd = normalize(vP - cameraPosition);
  vec3 c = cameraPosition - rd * dot(cameraPosition, rd);
  float q = length(c), h = max(q - 1., 0.);
  float luz = smoothstep(-.55, .75, dot(c / q, uSol));
  vec3 col = mix(vec3(.10, .22, .72), vec3(.42, .66, 1.), luz);
  col *= (exp(-h * 26.) * .62 + exp(-h * 6.) * .26) * (.35 + .65 * luz) * smoothstep(.40, .12, h);
  gl_FragColor = vec4(col, max(col.r, max(col.g, col.b))); // alfa premultiplicado
}`;
const VERT = `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;

/** Trayectoria de un pago: círculo máximo que se eleva sobre la superficie. */
class Ruta extends THREE.Curve<THREE.Vector3> {
  private w: number;
  constructor(private a: THREE.Vector3, private b: THREE.Vector3) { super(); this.w = a.angleTo(b); }
  override getPoint(t: number, r = new THREE.Vector3()) {
    const s = sin(this.w), p = sin((1 - t) * this.w) / s, q = sin(t * this.w) / s;
    const alto = 1.004 + 0.32 * (this.w / PI + 0.12) * sin(PI * t);
    return r.copy(this.a).multiplyScalar(p).addScaledVector(this.b, q).multiplyScalar(alto);
  }
}

/** Tubo de grosor constante en pantalla; el tramo visible y la estela se controlan en el shader. */
function trazo(ruta: Ruta, rayas = 0) {
  const geo = new THREE.TubeGeometry(ruta, 160, 1, 8, false);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uFin: { value: 0 }, uGrosor: { value: 0.004 }, uAlfa: { value: 1 }, uCola: { value: 0.25 }, uRayas: { value: rayas }, uDes: { value: 0 } },
    vertexShader: `uniform float uGrosor; varying float vT;
      void main(){ vT = uv.x; vec3 p = position - normal * (1. - uGrosor); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `uniform float uFin, uAlfa, uCola, uRayas, uDes; varying float vT;
      void main(){ if (vT > uFin) discard; if (uRayas > 0. && fract(vT * uRayas - uDes) > .5) discard;
        float k = vT / max(uFin, .001); gl_FragColor = vec4(mix(vec3(.55,.74,1.), vec3(1.), k), uAlfa * mix(uCola, 1., k * k)); }`,
  });
  const malla = new THREE.Mesh(geo, mat);
  malla.frustumCulled = false; malla.visible = false; malla.renderOrder = 2;
  return { malla, u: mat.uniforms };
}

interface Ciudad { nombre: string; zona: string; v: THREE.Vector3; el: HTMLButtonElement; texto: HTMLElement; ruta?: Ruta; arco?: ReturnType<typeof trazo>; cabeza?: THREE.Sprite; vuelo?: { t: number; alfa: number } }
interface Camara { x: number; y: number; r: number; lon: number; lat: number }

const LUGARES: [string, number, number, string][] = [
  ["Madrid", -3.7, 40.4, "Europe/Madrid"], ["Londres", -0.13, 51.5, "Europe/London"], ["Nueva York", -74, 40.7, "America/New_York"],
  ["Ciudad de México", -99.1, 19.4, "America/Mexico_City"], ["São Paulo", -46.6, -23.5, "America/Sao_Paulo"], ["Dubái", 55.3, 25.2, "Asia/Dubai"],
  ["Singapur", 103.8, 1.35, "Asia/Singapore"], ["Tokio", 139.7, 35.7, "Asia/Tokyo"],
];
const TURNOS = [7, 2, 5, 4, 1, 6, 3];
const IMPORTES = [90, 120, 240, 420, 680, 950, 1200];
/** Parte del trayecto Madrid–Tokio recorrida en cada paso. */
const RECORRIDO = [0, 0, 0, 0.46, 0.74, 1];
const FOV = 26;

export function iniciaGlobo() {
  const escena = document.getElementById("escena")!, lienzo = document.getElementById("globo") as HTMLCanvasElement;
  const pasos = [...document.querySelectorAll<HTMLElement>(".paso")];
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let render: THREE.WebGLRenderer;
  try { render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch { return; } // sin WebGL queda el fondo liso y todo el contenido
  render.outputColorSpace = THREE.LinearSRGBColorSpace;

  const mundo = new THREE.Scene(), camara = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);
  camara.up.set(0, 0, 1);
  const uSol = { value: sol() }, uPx = { value: 0.2 };
  const carga = new THREE.TextureLoader();
  const textura = (n: string) => carga.loadAsync(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/globo/${n}.webp`).then((t) => {
    t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
  });

  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 64, 48), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { uSol }, vertexShader: VERT, fragmentShader: HALO }));
  mundo.add(halo);

  /* ciudades */
  const caja = document.getElementById("ciudades")!;
  const ciudades: Ciudad[] = LUGARES.map(([nombre, lon, lat, zona], i) => {
    const el = document.createElement("button");
    el.type = "button"; el.className = "ciudad" + (i ? "" : " origen");
    el.innerHTML = `<i></i><span><b>${nombre}</b><span></span></span>`;
    if (i) el.setAttribute("aria-label", `Enviar un pago simulado a ${nombre}`); else { el.tabIndex = -1; el.setAttribute("aria-hidden", "true"); }
    caja.append(el);
    return { nombre, zona, v: vec(lon, lat), el, texto: el.querySelector("span > span")! };
  });
  const [madrid] = ciudades, tokio = ciudades[7];

  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff"); g.addColorStop(0.15, "#fff"); g.addColorStop(0.2, "rgba(170,205,255,.6)"); g.addColorStop(0.45, "rgba(120,170,255,.18)"); g.addColorStop(1, "rgba(120,170,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const brillo = new THREE.CanvasTexture(c);
  const cabeza = () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brillo, transparent: true, depthTest: false, depthWrite: false }));
    s.visible = false; s.renderOrder = 3; mundo.add(s); return s;
  };
  for (const l of ciudades.slice(1)) {
    l.ruta = new Ruta(madrid.v, l.v); l.arco = trazo(l.ruta); l.cabeza = cabeza(); mundo.add(l.arco.malla);
    l.el.onclick = () => envia(l);
  }
  const plan = trazo(tokio.ruta!, 46), viaje = trazo(tokio.ruta!), guia = cabeza();
  plan.u.uFin.value = 1; plan.u.uCola.value = 1; viaje.u.uCola.value = 0.35;
  mundo.add(plan.malla, viaje.malla);

  const reloj = () => {
    uSol.value.copy(sol());
    for (const l of ciudades) if (!l.el.classList.contains("pagada")) l.texto.textContent = hora(l.zona);
    document.querySelectorAll("[data-tokio]").forEach((e) => (e.textContent = hora(tokio.zona)));
  };
  reloj(); setInterval(reloj, 15e3);

  const marca = (l: Ciudad, importe?: number) => {
    l.el.classList.toggle("pagada", !!importe); l.el.classList.toggle("llama", !!importe);
    l.texto.textContent = importe ? `${importe} € pagados` : hora(l.zona);
  };
  function envia(l: Ciudad) {
    if (l.vuelo) return;
    const importe = IMPORTES[(Math.random() * IMPORTES.length) | 0], v = (l.vuelo = { t: 0, alfa: 1 });
    gsap.timeline({ onComplete: () => { l.vuelo = undefined; } })
      .to(v, { t: 1, duration: quieto ? 0 : 2.1, ease: "power2.inOut" })
      .add(() => marca(l, importe))
      .to(v, { alfa: 0, duration: 0.7 }, "+=1.6")
      .add(() => { if (!(l === tokio && estado.p > 4.6)) marca(l); });
  }

  /* medidas */
  let W = 1, H = 1, columna = 0, alto = 0;
  const movil = () => W <= 820;
  function mide() {
    W = escena.clientWidth; H = escena.clientHeight;
    const portada = pasos[0].getBoundingClientRect(), acc = pasos[0].querySelector(".acciones")! as HTMLElement;
    const intro = pasos[0].querySelector(".intro") as HTMLElement;
    const izq = (pasos[0].querySelector(".marco") as HTMLElement).getBoundingClientRect().left + 20;
    columna = max(intro.getBoundingClientRect().right, izq + 27 * 16); alto = acc.getBoundingClientRect().bottom - portada.top;
    render.setPixelRatio(min(devicePixelRatio || 1, 2)); render.setSize(W, H, false);
    camara.aspect = W / H;
  }

  /* cámara: una posición por paso */
  function toma(i: number): Camara {
    const b = min(W * 0.32, H * 0.44);
    const t = movil()
      ? [[0.5, 0.8, W * 0.56, 0, 0], [0.5, 0.27, W * 0.66, -3, 36], [0.5, 0.27, W * 0.6, 128, 30], [0.5, 0.29, W * 0.46, 66, 50], [0.5, 0.27, W * 0.54, 108, 46], [0.5, 0.26, W * 0.7, 136, 33]][i]
      : [[0.715, 0.54, b, 0, 0], [0.8, 0.58, b * 1.34, 2, 34], [0.745, 0.55, b * 1.14, 126, 30], [0.72, 0.55, b * 0.98, 66, 50], [0.735, 0.56, b * 1.08, 106, 46], [0.8, 0.58, b * 1.38, 130, 33]][i];
    let [cx, cy, r, lon, lat] = t;
    if (!movil()) cx = max(cx, (columna + 22 + r) / W); else if (!i) cy = max(cy, (alto + 38 + r) / H);
    return { x: cx * W, y: cy * H, r, lon, lat };
  }

  const estado = { p: 0, entrada: quieto ? 1 : 0 };
  function objetivo() {
    const m = escena.getBoundingClientRect().top + H / 2; let p = 0;
    pasos.forEach((a, i) => { const q = a.getBoundingClientRect(), k = (m - q.top) / q.height - 0.5; if (k >= -0.5) p = i + k; });
    return min(pasos.length - 1, max(0, p));
  }

  /* giro con el dedo o el ratón */
  let giro = 0, incl = 0, inercia = 0, suelto = -1e5, fase = 0, prox = 1500, turno = 0;
  let arrastre: { x: number; y: number; t: number } | null = null;
  lienzo.addEventListener("pointerdown", (e) => { if (estado.p > 0.4) return; arrastre = { x: e.clientX, y: e.clientY, t: e.timeStamp }; inercia = 0; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener("pointermove", (e) => {
    if (!arrastre) return;
    const k = 60 / toma(0).r, dx = (e.clientX - arrastre.x) * k;
    giro -= dx; inercia = -dx / max(8, e.timeStamp - arrastre.t);
    if (e.pointerType === "mouse") incl = min(45, max(-60, incl + (e.clientY - arrastre.y) * k));
    arrastre = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  });
  for (const t of ["pointerup", "pointercancel"]) lienzo.addEventListener(t, () => { arrastre = null; suelto = performance.now(); });

  const pt = new THREE.Vector3(), haciaCam = new THREE.Vector3();
  let visible = true, pagado = false;

  /** Punto del mundo en píxeles, y si el globo lo tapa. */
  function proyecta(p: THREE.Vector3) {
    haciaCam.copy(camara.position).sub(p);
    const L = haciaCam.length(), d = haciaCam.divideScalar(L), b = p.dot(d), dis = b * b - (p.lengthSq() - 1);
    const tapado = dis > 0 && Math.sqrt(dis) - b > 0.02;
    pt.copy(p).project(camara);
    return { x: (pt.x + 1) / 2 * W, y: (1 - pt.y) / 2 * H, tapado, frente: p.dot(d) / p.length(), lejos: L };
  }

  function cuadro(_: number, dt: number) {
    const rc = escena.getBoundingClientRect();
    visible = rc.bottom > 0 && !document.hidden;
    if (!visible) return;
    dt = min(dt, 50);
    const meta = objetivo(); estado.p = quieto ? meta : mezcla(estado.p, meta, 1 - Math.exp(-dt / 130));
    const p = estado.p, i = min(pasos.length - 2, p | 0), u = suave((p - i - 0.12) / 0.76), A = toma(i), B = toma(i + 1), portada = 1 - suave(p / 0.55);

    if (!quieto && !arrastre) fase += dt * portada;
    if (!arrastre) { giro += inercia * dt; inercia *= 0.94; if (performance.now() - suelto > 3500) { giro *= 0.985; incl *= 0.985; } }
    if (i === 0) { A.lon = 8 + 58 * sin(fase * 0.00016 - 0.35) + giro - (1 - estado.entrada) * 110; A.lat = 24 + incl; A.r *= mezcla(0.55, 1, estado.entrada); }
    const dl = (((B.lon - A.lon + 540) % 360) + 360) % 360 - 180;
    const cx = mezcla(A.x, B.x, u), cy = mezcla(A.y, B.y, u), r = mezcla(A.r, B.r, u), lat = mezcla(A.lat, B.lat, u), lon = A.lon + dl * u;

    // la distancia se elige para que el globo mida r píxeles de radio, y el encuadre se desplaza hasta (cx, cy)
    const f = H / 2 / Math.tan((FOV / 2) * RAD), dist = Math.hypot(1, f / r);
    camara.position.copy(vec(lon, lat)).multiplyScalar(dist); camara.lookAt(0, 0, 0);
    camara.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); camara.updateMatrixWorld();
    uPx.value = 1300 / (r * render.getPixelRatio());
    const px = (d: number) => d / f; // tamaño en el mundo de un píxel a distancia d

    const pinta = (a: ReturnType<typeof trazo>, fin: number, alfa: number, grosor: number) => {
      a.malla.visible = alfa > 0.01 && fin > 0; a.u.uFin.value = fin; a.u.uAlfa.value = alfa; a.u.uGrosor.value = px(dist - 0.9) * grosor / 2;
    };
    const punta = (s: THREE.Sprite, ruta: Ruta, t: number, alfa: number, tam: number) => {
      ruta.getPoint(t, s.position); const q = proyecta(s.position);
      s.visible = alfa > 0.01 && !q.tapado; s.material.opacity = alfa; s.scale.setScalar(px(q.lejos) * tam);
    };

    if (!quieto && !arrastre && p < 0.3 && estado.entrada > 0.95 && (prox -= dt) < 0) { prox = 1500; envia(ciudades[TURNOS[turno++ % TURNOS.length]]); }
    for (const l of ciudades.slice(1)) {
      const v = l.vuelo; if (!v) { l.arco!.malla.visible = l.cabeza!.visible = false; continue; }
      pinta(l.arco!, v.t, v.alfa * portada, 2.6); punta(l.cabeza!, l.ruta!, v.t, v.t < 1 ? portada : 0, 40);
    }

    const t = mezcla(RECORRIDO[i], RECORRIDO[i + 1], u), hay = suave((p - 1.3) / 0.5);
    pinta(plan, 1, hay * 0.7, 1.8); pinta(viaje, t, hay, 4.6);
    if (!quieto) plan.u.uDes.value += dt * 0.0006;
    punta(guia, tokio.ruta!, t, t > 0 && t < 0.995 ? 1 : 0, 66);
    const ahora = p > 4.7; if (ahora !== pagado) { pagado = ahora; marca(tokio, ahora ? 680 : undefined); }
    if (!pagado && !tokio.vuelo) tokio.el.classList.toggle("llama", p > 1.7 && p < 2.4);

    ciudades.forEach((l, k) => {
      const q = proyecta(l.v), a = min(1, max(0, (q.frente - 0.1) * 6)) * (k === 0 || k === 7 ? 1 : portada) * estado.entrada;
      l.el.style.opacity = String(a); l.el.style.visibility = a > 0.05 ? "visible" : "hidden"; l.el.disabled = p > 0.5;
      const ancho = (l.el.lastElementChild as HTMLElement).offsetWidth, izq = q.x + ancho + 14 > W - 6;
      l.el.style.transform = `translate(${q.x}px,${q.y}px)`;
      l.el.style.setProperty("--dx", izq ? `${-ancho - 6}px` : "6px");
      l.el.style.setProperty("--dy", k === 1 ? "-48px" : k === 0 ? "2px" : izq ? "8px" : "-20px");
    });
    render.render(mundo, camara);
  }

  new ResizeObserver(mide).observe(escena); mide(); document.fonts?.ready.then(mide);
  Promise.all([textura("tierra"), textura("luces"), textura("relieve")]).then(([tierra, luces, relieve]) => {
    mundo.add(new THREE.Mesh(new THREE.SphereGeometry(1, 160, 112), new THREE.ShaderMaterial({
      uniforms: { uTierra: { value: tierra }, uLuces: { value: luces }, uRelieve: { value: relieve }, uSol, uPx }, vertexShader: VERT, fragmentShader: TIERRA })));
    if (!quieto) { gsap.from(lienzo, { opacity: 0, duration: 0.8 }); gsap.to(estado, { entrada: 1, duration: 2.4, ease: "power3.out" }); }
    gsap.ticker.add(cuadro);
  });
}
