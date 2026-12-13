# Made in Abyss · Atlas del Abismo

Un atlas interactivo en español. La cámara comienza en Orth. El centro lleva a la siguiente capa y los signos + conducen a una zona cercana o a un objeto que puedes girar. Hay **24 vistas** distribuidas entre la superficie y siete capas. El recorrido es finito y reversible.

![Orth sobre el Abismo](public/dive/orth-wide.webp)

### Primer descenso

1. Apunta a **Calle del mercado** y gira la rueda hacia arriba. Elige la **Brújula estelar** y arrástrala para ver los anillos de perfil.
2. Aleja dos veces la cámara para regresar a Orth. Acércate al centro y busca la góndola en movimiento.
3. Pulsa **3** y entra en **Madriguera**. Abre la ficha desde el título. **Ver fotograma del anime** consulta una imagen estática del episodio correspondiente.
4. Pulsa **4** y elige **Orilla del estanque** o **Fortuna eterna**. El ojo oculta las etiquetas. El botón de pausa detiene el movimiento ambiental.

## Ejecutar

Usa Node.js 24 y npm. El proyecto se sirve como aplicación estática. El motor, los modelos y las ilustraciones son locales. Los fotogramas opcionales se solicitan a miabyss.com únicamente al pulsar el botón de comparación.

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

La ruta base de Vite es relativa. Sirve el contenido de `dist/` en HTTPS o en localhost para habilitar el service worker. La primera carga necesita conexión. La caché de producción incluye el motor de navegación, los dibujos y las fuentes. Un cambio en los recursos genera otra versión de la caché.

## Explorar

| Control | Función |
| --- | --- |
| Rueda arriba, abrir dos dedos, pulsar un destino o doble clic | Entrar en la dirección señalada en 2.5D |
| Rueda abajo, cerrar dos dedos o Volver | Volver por el mismo camino, incluidas las visitas laterales |
| Arrastrar o flechas laterales | Mirar alrededor o girar el modelo de cerca |
| + y −, flechas abajo y arriba | Descender por el eje principal o regresar |
| 0 a 7, Inicio | Saltar a una región o regresar a Orth |
| / y Esc | Buscar y volver |
| Botón de capas bajo el zoom | Comparar el dibujo completo con la escala vertical |
| 2D | Recorrer el corte con la rueda, filtrar fichas o iniciar el recorrido de 13 paradas |
| Cuaderno | Volver a las fichas guardadas, anotar y exportar a Markdown |

En 2D, el doble clic, el pellizco o Ctrl + rueda permiten entrar a la zona indicada al llegar a 2×. Las preferencias de movimiento reducido desactivan la animación al iniciar. La pausa también se puede cambiar en la barra superior.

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
- [Rutas](src/dive/path.ts) mantiene la pila de decisiones y la posición continua de la cámara. [Controles](src/dive/Dive.tsx) traduce rueda, teclado y gestos a esa misma posición.
- [Escenas](src/dive/models.ts) compone las jerarquías de Three.js y anima las articulaciones. [Renderizado](src/dive/paint.ts) proyecta geometría con una cámara en perspectiva, compone dos escalas durante la transición y precarga los fondos contiguos. Usa WebGL 2 o, si falta, un rasterizador de triángulos con búfer de profundidad. Los fondos son 16 panorámicas y vistas cercanas pintadas. El desplazamiento 2.5D se limita a las rutas señaladas.
- [Pruebas de navegación](tests/dive.test.mjs) cubren la ida y el regreso por cada rama, la oclusión y la animación de los modelos a dos tamaños de pantalla.
- [Cuaderno](src/book.ts) gestiona la persistencia. [Pruebas](tests/atlas.test.mjs) verifica datos, proyección, profundidad, enlaces internos, zoom y cobertura de las uniones.
- El campo `kind` sigue el orden lugares, personajes, flora y fauna, objetos, sucesos y misterios (0–5). `spoiler` aumenta de 0 a 4 según el avance de lectura. `portrait` selecciona la celda de una de dos láminas de cuatro columnas y tres filas. `depth` solo se rellena si hay una referencia y pasa a ser un ancla del perfil.

## Fuentes y créditos

Proyecto independiente de fans de *Made in Abyss*, obra de Akihito Tsukushi. No tiene afiliación oficial. El arte se generó para esta aplicación con IA y puede diferir de los diseños originales. Los nombres en español son traducciones editoriales y pueden variar entre ediciones.

- Referencia de interacción [Zoomquilt](https://zoomquilt.org/). Los puntos de entrada se bifurcan y el descenso termina en la capa VII.
- Referencias de forma y color en las galerías oficiales de [aves](https://miabyss.com/story05.html), [la pared](https://miabyss.com/story09.html) y [las copas](https://miabyss.com/story10.html). Las comparaciones se definen en [Still](src/Still.tsx). Los exploradores y la fauna en movimiento son diseños originales. El contenido de los enlaces puede revelar la trama.
- [Sitio oficial y presentación del manga](https://miabyss.com/comics.html)
- [Primera temporada](https://miabyss.com/story01.html) y [segunda temporada](https://miabyss.com/story/story01.html)
- [Orth](https://madeinabyss.fandom.com/wiki/Orth) y [estructura del Abismo](https://madeinabyss.fandom.com/wiki/The_Abyss)
- Fuentes comunitarias por capa [I](https://madeinabyss.fandom.com/wiki/1st_Layer), [II](https://madeinabyss.fandom.com/wiki/2nd_Layer), [III](https://madeinabyss.fandom.com/wiki/3rd_Layer), [IV](https://madeinabyss.fandom.com/wiki/4th_Layer), [V](https://madeinabyss.fandom.com/wiki/5th_Layer), [VI](https://madeinabyss.fandom.com/wiki/6th_Layer) y [VII](https://madeinabyss.fandom.com/wiki/7th_Layer).
- Tipografías Cinzel, Alegreya y Source Sans 3 distribuidas mediante Fontsource. Iconos de Lucide.

