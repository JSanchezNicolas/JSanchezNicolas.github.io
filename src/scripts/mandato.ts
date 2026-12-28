/** Demostración del TFM: un mandato firmado de verdad con ECDSA y un control que lo verifica antes de cada pago. */
interface Mandato { paises: string[]; limite: number; presupuesto: number; emitido: string }
interface Pago { ciudad: string; pais: string; concepto: string; importe: number }
type Decision = { estado: "bien" | "aviso" | "mal"; titulo: string; motivo: string };

const LIMITE = 1500;
const PAGOS: Pago[] = [
  { ciudad: "Londres", pais: "Reino Unido", concepto: "licencia de software", importe: 420 },
  { ciudad: "Tokio", pais: "Japón", concepto: "traducción de contenidos", importe: 680 },
  { ciudad: "Londres", pais: "Reino Unido", concepto: "licencia ampliada", importe: 1400 },
  { ciudad: "Tokio", pais: "Japón", concepto: "campaña anual", importe: 1900 },
  { ciudad: "Singapur", pais: "Singapur", concepto: "servidor nuevo", importe: 120 },
];
const HABITUAL: Record<string, number> = { Londres: 430, Tokio: 700 };
const ALGORITMO = { name: "ECDSA", hash: "SHA-256" };

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const euros = (n: number) => n.toLocaleString("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 0 });
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

let mandato: Mandato;
let claves: CryptoKeyPair;
let firma: ArrayBuffer;
let gastado = 0;

const datos = () => new TextEncoder().encode(JSON.stringify(mandato));
const firmaValida = () => crypto.subtle.verify(ALGORITMO, claves.publicKey, firma, datos());

async function decide(p: Pago): Promise<Decision> {
  const no = (motivo: string): Decision => ({ estado: "mal", titulo: "Rechazado.", motivo });
  if (!(await firmaValida())) return no("La firma no corresponde a este mandato.");
  if (!mandato.paises.includes(p.pais)) return no(`El mandato no permite pagar en ${p.pais}.`);
  if (p.importe > mandato.limite) return no(`Supera el máximo de ${euros(mandato.limite)} por pago.`);
  if (p.importe > mandato.presupuesto - gastado) return no("No queda presupuesto suficiente este mes.");
  if (p.importe > 3 * HABITUAL[p.ciudad])
    return { estado: "aviso", titulo: "Retenido para que lo revises.", motivo: `Cumple el mandato, pero lo habitual con ${p.ciudad} son ${euros(HABITUAL[p.ciudad])}.` };
  gastado += p.importe;
  return { estado: "bien", titulo: "Pagado.", motivo: "Firma, país, importe y presupuesto correctos." };
}

async function pintaMandato() {
  const valida = await firmaValida();
  $("limite").textContent = euros(mandato.limite);
  $("limite").toggleAttribute("data-cambiado", mandato.limite !== LIMITE);
  $("presupuesto").textContent = euros(mandato.presupuesto);
  $("queda").textContent = euros(mandato.presupuesto - gastado);
  $("sello").toggleAttribute("data-roto", !valida);
  $("sello-titulo").textContent = valida ? "Firma válida" : "Firma no válida";
  $("sello-texto").textContent = valida ? hex(firma).slice(0, 24) + "…" : "El mandato cambió después de firmarse.";
  $<HTMLButtonElement>("manipular").disabled = !valida;
}

function pintaPagos() {
  const plantilla = $<HTMLTemplateElement>("plantilla-pago");
  $("lista").replaceChildren(...PAGOS.map((p) => {
    const boton = plantilla.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
    const pon = (campo: string, texto: string) => (boton.querySelector(`[data-${campo}]`)!.textContent = texto);
    pon("concepto", `${p.ciudad}: ${p.concepto}`);
    pon("importe", euros(p.importe));
    boton.onclick = async () => {
      const d = await decide(p);
      boton.dataset.estado = d.estado;
      pon("veredicto", d.titulo);
      pon("motivo", d.motivo);
      pintaMandato();
    };
    return boton;
  }));
}

async function empieza() {
  mandato = { paises: ["Reino Unido", "Japón"], limite: LIMITE, presupuesto: 3000, emitido: new Date().toISOString() };
  gastado = 0;
  claves = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  firma = await crypto.subtle.sign(ALGORITMO, claves.privateKey, datos());
  pintaPagos();
  await pintaMandato();
  document.querySelectorAll("[data-firma]").forEach((e) => (e.textContent = hex(firma).slice(0, 24) + "…"));
}

$("manipular").onclick = () => { mandato.limite = 5000; pintaPagos(); pintaMandato(); };
$("reiniciar").onclick = empieza;
$("pdf").onclick = () => print();

if (window.crypto?.subtle) empieza();
else {
  $("sello-titulo").textContent = "Demostración no disponible";
  $("sello-texto").textContent = "Abre la página con https para poder firmar.";
}
