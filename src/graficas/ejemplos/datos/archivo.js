// Lee un archivo de datos de esta carpeta. Las rutas van escritas una por una
// para que Vite las incluya también al construir la galería (npm run construir).
const RUTAS = {
  "entidades.geojson": new URL("./entidades.geojson", import.meta.url),
};

export const archivo = (nombre) => {
  const ruta = RUTAS[nombre];
  if (!ruta) throw new Error(`archivo(): no está registrado «${nombre}» en ejemplos/datos/archivo.js`);
  return {json: () => fetch(ruta).then((r) => r.json()), text: () => fetch(ruta).then((r) => r.text())};
};
