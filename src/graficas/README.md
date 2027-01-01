# Gráficas

Los módulos que dibujan las gráficas de las plantillas de análisis. Llegaron en `componentes_graficas/` del paquete de la segunda ronda (diciembre de 2026) y aquí está la copia que usa la plataforma.

| Carpeta o archivo | Qué es |
|---|---|
| `formas/` | Un archivo por gráfica. El comentario del inicio dice qué pregunta responde y cuándo no usarla |
| `paleta.js`, `paletas-catalogo.js` | Los colores, en claro y en oscuro |
| `formato.js` | Cómo se escriben las cifras y el nivel de los intervalos (90%) |
| `globo.js` | El globo al pasar el cursor o tocar una marca |
| `geografia.js` | Entidades, regiones y la proyección de los mapas |
| `geometrias/` | Los límites de las entidades de 2010 y 2020, del Marco Geoestadístico del INEGI, sin cambios. Cada edición usa los suyos; al agregar un año, también va en `MAP_YEARS` del servidor (`template-charts.ts`) |
| `estilos/` | Las hojas de estilo; las carga `Grafica` |
| `ejemplos/` | Datos inventados para la página de prueba. Sólo los de las gráficas ya revisadas en la plataforma |

## Cómo se usa una gráfica

Cada gráfica es una función que recibe filas y opciones y devuelve un nodo ya dibujado. El componente `Grafica` (`components/shared/grafica/`) la monta y la vuelve a dibujar cuando cambia el ancho, el tema o los datos:

```tsx
const dibujar = useCallback(
  async (ancho: number) => {
    const { piramide } = await import('../../graficas/formas/piramide.js');
    return piramide(filas, { ancho, edad: (d) => d.edad /* … */ });
  },
  [filas],
);
return <Grafica dibujar={dibujar} />;
```

- Importa cada gráfica **de su archivo y con `import()`**, no de `formas/index.js`: así el navegador sólo descarga la que se muestra.
- `dibujar` va en un `useCallback`. Sin él, la gráfica se vuelve a dibujar en cada render.

Las plantillas de análisis usan seis (`puntosIntervalo`, `dumbbell`, `diferenciaMargen`, `piramide`, `combinaciones` y `coropleta`) desde `components/shared/result-chart/PackageCharts.tsx`. Las barras, las paletas, las barras apiladas, la cifra destacada y la tabla son de la plataforma (`ResultChart.tsx`), con los colores de `paleta.js`.

Para verlas: `npm run dev` y http://localhost:4200/dev/graficas. Esa página no existe en producción. Para agregar una gráfica se copia su ejemplo a `ejemplos/` y se agrega a la lista de `components/chart-gallery/ChartGallery.tsx`.

## Lo que cambiamos de los módulos originales

Si llega una versión nueva del paquete, hay que volver a aplicarlo (`graficas.spec.ts` avisa si falta):

- **El porcentaje va sin espacio** («12.3%», no «12.3 %»), como en el resto de la plataforma. Está en `formato.js` y en nueve gráficas: `apiladas-flujo`, `barras-apiladas`, `concentracion`, `hexbin`, `histograma`, `puntos-intervalo`, `tabla-minigraficas`, `tabla-precision` y `ternario`.
- **Menos marcas en el eje en pantallas angostas**, en `puntos-intervalo`, `diferencia-margen` y `dumbbell`: con la letra de la plataforma, más ancha, se encimaban.
- **El intervalo ya calculado y otro orden**, en `puntos-intervalo` y `diferencia-margen` (opciones `intervalo` y `orden`; la segunda también `lado` y `formato`). Las plantillas le pasan a la gráfica el intervalo del servidor, para que diga lo mismo que la tabla. Sin esas opciones se usan como las originales.
- **El signo menos del eje** de `diferencia-margen` es «-», como en sus cifras y en la tabla.
- **Espacio para nombres largos**: el margen izquierdo de `piramide` y el alto de `combinaciones` dependen del nombre más largo.
- **El ancho de la leyenda** de `coropleta` deja lugar a sus márgenes: en teléfono sobresalía 15 píxeles.

La letra y los ajustes de las tablas no cambian los originales: están en `components/shared/grafica/grafica.css`.
