# Made in Abyss · Atlas del Abismo

Un mapa vertical interactivo en español para recorrer Orth y siete capas sin cambiar de escena. La vista inicial oculta los sucesos de la trama. **Recorrido** sigue 13 paradas, desde Riko hasta la frontera de lo conocido.

![Lámina de Orth y el borde del Abismo](public/art/rim.webp)

## Ejecutar

Usa Node.js 24 y npm. El proyecto se sirve como aplicación estática. Los recursos viven en este repositorio y no se necesitan claves ni una base de datos remota.

```sh
npm ci
npm run dev
```

Para probar y generar el directorio publicable `dist/` ejecuta lo siguiente.

```sh
npm test
npm run build
npm run preview
```

La ruta base de Vite es relativa. Sirve el contenido de `dist/` en HTTPS o en localhost para habilitar el service worker. La primera carga necesita conexión. La caché de producción incluye el motor de relieve, los dibujos y las fuentes. Un cambio en los recursos genera otra versión de la caché.

## Explorar

| Control | Función |
| --- | --- |
| Rueda, arrastre o gesto de un dedo | Desplazar el mapa |
| Doble clic, pellizco, Ctrl + rueda o + y − | Cambiar el zoom entre 1× y 32× |
| 0 a 7, Inicio | Saltar a una región o regresar a Orth |
| Flechas y avance o retroceso de página | Desplazar la vista |
| / y Esc | Buscar y volver |
| Botón de capas bajo el zoom | Comparar el dibujo completo con la escala vertical |
| 2.5D | Alternar inclinaciones con los controles de relieve |
| Cuaderno | Volver a las fichas guardadas, anotar y exportar a Markdown |

El minimapa aparece a 2.25×. Las cotas estimadas se activan automáticamente a 3× y se pueden cambiar en Filtros. La resolución del arte de fondo es finita. Al ampliar mucho, la utilidad principal son las fichas, la retícula y los detalles de ejemplares.

Las notas, la lectura y los marcadores se guardan en IndexedDB para el perfil y origen actuales. No se sincronizan. Exporta las notas antes de borrar datos del navegador. El enlace a una ficha contiene solo su identificador, por ejemplo `#reg`. El nivel de spoilers del destinatario sigue aplicando.

## Contenido

| Zona | Profundidad | Fichas |
| --- | --- | ---: |
| Orth | Superficie | 9 |
| I · Borde del Abismo | 0–1,350 m | 12 |
| II · Bosque de la Tentación | 1,350–2,600 m | 9 |
| III · La Gran Falla | 2,600–7,000 m | 8 |
| IV · Copas de los Gigantes | 7,000–12,000 m | 8 |
| V · Mar de Cadáveres | 12,000–13,000 m | 9 |
| VI · Capital de los que no Regresan | 13,000–15,500 m | 9 |
| VII · El Último Torbellino | Desde 15,500 m | 5 |

Hay 49 fichas con la configuración inicial y 69 al incluir el manga. El modo inicial mantiene los nombres, el paisaje y las descripciones generales de los personajes y de la maldición. Los enlaces externos y el archivo de datos pueden revelar la historia.

La profundidad en metros de una ficha procede de referencias de la obra o de la comunidad. Si se desconoce se muestra el intervalo de la capa. La lectura central es una interpolación por tramos entre hitos conocidos. Las últimas aguas y el umbral comparten una cota de 13,000 m a efectos del esquema. En la séptima capa no se extrapolan distancias. La ruta, el relieve, las posiciones laterales y las ilustraciones son interpretaciones. La vista a escala vertical compara solo la altura de las capas I a VI.

## Desarrollo

- [Datos del atlas](src/atlas.json) contiene las regiones y fichas. Usa un identificador estable por entrada para conservar las notas y los enlaces.
- [Coordenadas](src/world.ts) define una superficie lógica de 1024 × 5796, con cuatro láminas de 1536 y solapamientos de 116. Define las cotas, la cámara, la ruta y la proyección común.
- [Mapa](src/Map.tsx), [localizador](src/Locator.tsx) y [corte](src/Overview.tsx) controlan la navegación. Los marcadores conservan su tamaño de lectura independientemente del zoom.
- [Relieve](src/Relief.tsx) carga React Three Fiber y Three.js bajo demanda. El terreno usa una malla por lámina, una cámara ortográfica e iluminación en GLSL. El [rasterizador local](src/raster.ts) proyecta los mismos triángulos cuando WebGL 2 no está disponible.
- [Cuaderno](src/book.ts) gestiona la persistencia. [Pruebas](tests/atlas.test.mjs) verifica datos, proyección, profundidad, enlaces internos, zoom y cobertura de las uniones.
- El campo `kind` sigue el orden lugares, personajes, flora y fauna, objetos, sucesos y misterios (0–5). `spoiler` aumenta de 0 a 4 según el avance de lectura. `portrait` selecciona la celda de una de dos láminas de cuatro columnas y tres filas. `depth` solo se rellena si hay una referencia y pasa a ser un ancla del perfil.

## Fuentes y créditos

Proyecto independiente de fans de *Made in Abyss*, obra de Akihito Tsukushi. No tiene afiliación oficial. El arte se generó para esta aplicación con IA y puede diferir de los diseños originales. Los nombres en español son traducciones editoriales y pueden variar entre ediciones.

- [Sitio oficial y presentación del manga](https://miabyss.com/comics.html)
- [Primera temporada](https://miabyss.com/story01.html) y [segunda temporada](https://miabyss.com/story/story01.html)
- [Orth](https://madeinabyss.fandom.com/wiki/Orth) y [estructura del Abismo](https://madeinabyss.fandom.com/wiki/The_Abyss)
- Fuentes comunitarias por capa [I](https://madeinabyss.fandom.com/wiki/1st_Layer), [II](https://madeinabyss.fandom.com/wiki/2nd_Layer), [III](https://madeinabyss.fandom.com/wiki/3rd_Layer), [IV](https://madeinabyss.fandom.com/wiki/4th_Layer), [V](https://madeinabyss.fandom.com/wiki/5th_Layer), [VI](https://madeinabyss.fandom.com/wiki/6th_Layer) y [VII](https://madeinabyss.fandom.com/wiki/7th_Layer).
- Tipografías Cinzel, Alegreya y Source Sans 3 distribuidas mediante Fontsource. Iconos de Lucide.

