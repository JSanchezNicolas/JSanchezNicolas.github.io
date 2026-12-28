# jsancheznicolas.github.io

Mi portfolio y currículum. En la portada, un globo 3D sigue un pago simulado de Madrid a Tokio y explica la idea de mi TFM: agentes de IA que pagan dentro de un mandato firmado.

## Tecnologías

- **Astro** y **TypeScript** para la estructura
- **Three.js** con shaders propios para el globo: día y noche reales, relieve y luces de ciudades
- **GSAP** (ScrollTrigger y SplitText) para las animaciones
- **Tailwind CSS** para los estilos
- **Web Crypto** (ECDSA P-256) para firmar y verificar el mandato en el navegador

## Uso

```sh
npm install
npm run dev      # desarrollo en http://localhost:4321
npm run build    # comprueba los tipos y genera dist/
```

## Dónde está cada cosa

| Ruta | Contenido |
|---|---|
| `src/data/cv.ts` | Textos del currículum: experiencia, tecnologías, proyectos y formación |
| `src/pages/cv.astro` | CV de una hoja. Para actualizar el PDF: abrir `/cv/`, imprimir en A4 sin márgenes y guardarlo en `public/` |
| `src/components/` | Secciones de la página |
| `src/scripts/globo.ts` | Globo y pagos en vuelo |
| `src/scripts/mandato.ts` | Demostración del mandato firmado |
| `src/scripts/animaciones.ts` | Animaciones al desplazarse |

Cada cambio en `main` se publica con GitHub Actions.

## Créditos

Costas de Natural Earth, ciudades de GeoNames (`all-the-cities`), mapa de relieve incluido en `three-globe` (MIT) y tipografía Archivo (SIL OFL 1.1).
