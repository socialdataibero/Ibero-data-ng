// Ejemplo de «Barras apiladas al 100%» con datos inventados, sólo para ver la gráfica.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {barrasApiladas} from "../formas/index.js";
import {globo} from "../globo.js";
import {categorias} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: personas por año y categoría. La
  // parte de cada tramo se calcula sobre el total del año.
  const CATEGORIAS = ["Categoría A", "Categoría B", "Categoría C", "Otras"]; // la cuarta va en gris
  const filas = [
    {anio: 2000, categoria: "Categoría A", personas: 420000}, {anio: 2000, categoria: "Categoría B", personas: 310000},
    {anio: 2000, categoria: "Categoría C", personas: 180000}, {anio: 2000, categoria: "Otras", personas: 90000},
    {anio: 2010, categoria: "Categoría A", personas: 390000}, {anio: 2010, categoria: "Categoría B", personas: 350000},
    {anio: 2010, categoria: "Categoría C", personas: 210000}, {anio: 2010, categoria: "Otras", personas: 110000},
    {anio: 2020, categoria: "Categoría A", personas: 350000}, {anio: 2020, categoria: "Categoría B", personas: 380000},
    {anio: 2020, categoria: "Categoría C", personas: 260000}, {anio: 2020, categoria: "Otras", personas: 120000},
  ];

  const color = categorias(CATEGORIAS); // color por categoría, nunca por posición
  const g = globo({
    marca: (d) => d.anio,
    grupo: (d) => d.categoria,
    color: (d) => color(d.categoria),
    valor: (d) => d.parte, // la forma agrega parte (0 a 100) y total
    formato: "pct",
    personas: (d) => d.personas,
    universo: (d) => d.total,
    unidad: "habitantes",
  });

  display(barrasApiladas(filas, {
    ancho: Math.min(width, 980),
    fila: (d) => d.anio,
    categoria: (d) => d.categoria,
    valor: (d) => d.personas,
    categorias: CATEGORIAS,
    color,
    globo: g,
  }));

  return nodos;
}
