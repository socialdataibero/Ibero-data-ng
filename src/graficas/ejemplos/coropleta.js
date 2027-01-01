// Ejemplo de «Mapa por color (coropleta)» con datos inventados, sólo para ver la gráfica.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {coropleta} from "../formas/index.js";
import {globo} from "../globo.js";
import {rampaTema, P} from "../paleta.js";
import {nombreEntidad} from "../geografia.js";
import {archivo} from "./datos/archivo.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  const geo = await archivo("entidades.geojson").json();

  // Datos inventados, solo para el ejemplo: personas que cumplen (num) y
  // población (den) por entidad. La clave es de dos dígitos, como la del
  // geojson. Las entidades que faltan salen como Sin dato.
  const filas = [
    {cve: "07", entidad: "Chiapas", num: 1900000, den: 4600000},
    {cve: "09", entidad: "Ciudad de México", num: 1250000, den: 8600000},
    {cve: "14", entidad: "Jalisco", num: 2050000, den: 7800000},
    {cve: "15", entidad: "Estado de México", num: 3100000, den: 15200000},
    {cve: "19", entidad: "Nuevo León", num: 980000, den: 5400000},
    {cve: "20", entidad: "Oaxaca", num: 2150000, den: 3800000},
    {cve: "31", entidad: "Yucatán", num: 1020000, den: 2100000},
  ].map((d) => ({...d, pct: (100 * d.num) / d.den}));
  const valores = new Map(filas.map((d) => [d.cve, d]));

  const g = globo({
    grupo: (d) => d.entidad ?? nombreEntidad(d.cve), // una entidad sin dato trae solo su clave
    color: () => P.tonoTexto,
    valor: (d) => d.pct,
    formato: "pct",
    personas: (d) => d.num,
    universo: (d) => d.den,
    unidad: "habitantes",
  });

  display(coropleta(geo, valores, {
    ancho: Math.min(width, 980),
    valor: (d) => d.pct,
    escala: rampaTema([0, 80]), // dominio FIJO
    tituloLeyenda: "Porcentaje",
    marcasLeyenda: [0, 20, 40, 60, 80],
    formatoLeyenda: (x) => (x === 80 ? "80 o más" : String(x)),
    globo: g,
  }));

  return nodos;
}
