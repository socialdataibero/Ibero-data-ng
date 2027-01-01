// Ejemplo de «Tabla con precisión» con datos inventados, sólo para ver la gráfica.
// Usa también la hoja estilos/graficas-comparacion.css.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {tablaPrecision} from "../formas/tabla-precision.js";
import {globo} from "../globo.js";
import {P} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: porcentaje (pct) y su error
  // estándar en puntos (ee), una fila por entidad.
  const nacional = {entidad: "Todo el país", pct: 34.2, ee: 0.4, casos: 21000};
  const filas = [
    {entidad: "Ciudad de México", pct: 48.5, ee: 1.6, casos: 1400},
    {entidad: "Jalisco", pct: 36.1, ee: 2.2, casos: 900},
    {entidad: "Oaxaca", pct: 27.4, ee: 4.9, casos: 310},
    {entidad: "Chiapas", pct: 22.8, ee: 7.5, casos: 120},
  ];

  const g = globo({
    grupo: (d) => d.entidad,
    color: () => P.tonoTexto,
    valor: (d) => d.pct,
    formato: "pct",
    precision: (d) => ({valor: d.pct, ee: d.ee, casos: d.casos}),
  });

  display(tablaPrecision(filas, {
    ancho: Math.min(width, 980),
    nombre: (d) => d.entidad,
    valor: (d) => d.pct,
    ee: (d) => d.ee,
    referencia: nacional, // va arriba y marca una raya en cada intervalo
    dominio: [0, 100], // FIJO
    globo: g,
  }));

  return nodos;
}
