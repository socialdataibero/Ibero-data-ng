// Ejemplo de «Cifra destacada» con datos inventados, sólo para ver la gráfica.
// Usa también la hoja estilos/graficas-comparacion.css.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {cifra} from "../formas/cifra.js";
import {globo} from "../globo.js";
import {significado, P} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: una tarjeta por ámbito, con su serie.
  const serie = (valores) => [2016, 2018, 2020, 2022, 2024].map((anio, i) => ({anio, pct: valores[i], ee: 0.6}));
  const tarjetas = [
    {nombre: "Urbano", filas: serie([59.5, 65.8, 78.3, 81.6, 85.5])},
    {nombre: "Rural", filas: serie([28.9, 34.1, 47.7, 56.5, 62.3])},
  ];

  const SIG = significado({baja: "baja", sube: "sube", gris: "sin cambio claro"});
  const g = globo({
    marca: (d) => d.anio,
    color: () => P.tonoTexto,
    valor: (d) => d.pct,
    formato: "pct",
  });

  display(cifra(tarjetas, {
    ancho: width,
    x: (d) => d.anio,
    valor: (d) => d.pct,
    ee: (d) => d.ee,
    elegido: 2024, // año de la cifra grande
    dominioY: [0, 100], // FIJO y común a todas
    sig: SIG,
    globo: g,
  }));

  return nodos;
}
