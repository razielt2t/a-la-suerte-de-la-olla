# ¡A la suerte de la olla!

**Jugar:** https://razielt2t.github.io/a-la-suerte-de-la-olla/
**App para Android:** [bajar el APK](https://github.com/razielt2t/a-la-suerte-de-la-olla/releases/latest/download/A-la-olla.apk). Se instala una vez; después el juego se actualiza solo.
**iPhone:** abrir el enlace en Safari → Compartir → Agregar a inicio.

Publicar una versión: `python publicar.py "qué cambió"`. Rehacer el APK (solo si cambia `android/`): `bash android/armar.sh`.


Juego de fusión con física, con comida chilena. Sueltas comidas en una paila de greda y dos iguales se juntan en la siguiente. Hecho en HTML, CSS y JavaScript sin librerías ni compilación.

## Cómo correrlo en tu computador

Los módulos de JavaScript no cargan si abres `index.html` con doble clic. Hay que servir la carpeta:

```powershell
python -m http.server 8765 -d D:\a-la-suerte-de-la-olla
```

Después abre http://localhost:8765 en el navegador.

## Estructura

| Archivo | Qué hace |
|---|---|
| `index.html` | Pantallas y estructura |
| `css/style.css` | Estilos, tema claro y oscuro |
| `js/main.js` | Flujo del juego, pantallas, dibujo de la paila, portada |
| `js/config.js` | **Balance**: tamaños, puntos, tiempos, pailas, temporadas |
| `js/draw.js` | Ayudantes de dibujo y comidas base |
| `js/foods.js`, `js/foods2.js` | Los 8 menús con sus 10 comidas cada uno |
| `js/sprites.js` | Volumen 2.5D (luz, brillo y sombra que no giran) |
| `js/physics.js` | Física de círculos y fusiones |
| `js/missions.js` | Encargos |
| `js/audio.js` | Cueca generada y efectos de sonido |
| `js/share.js` | Imagen para compartir, enlaces de reto |
| `js/store.js` | Datos guardados en el navegador |
| `js/ads.js` | Gancho de anuncios con recompensa (sin conectar) |
| `js/analytics.js` | Gancho de métricas (hoy solo local) |
| `js/decor.js` | Fondo de fonda según temporada |
| `sw.js`, `manifest.webmanifest`, `icons/` | Instalable como app y uso sin internet |
| `_dev/` | Páginas para revisar los dibujos |
| `_archivo/` | Versiones anteriores de una sola página |

## Agregar una comida o un menú

Cada menú es una lista de 10 comidas, de la más chica a la más grande, en `js/foods.js` o `js/foods2.js`:

```js
{ n: 'Empanada', p: 'empanadas', d: (c, r, m) => { /* dibujo en canvas, radio r, expresión m */ } }
```

Después revisa el dibujo en `/_dev/sprites.html`.

## Enlaces de reto

`#reto-<menú>-<semilla>-<puntaje>`, por ejemplo `#reto-fonda-20261217-1240`. Quien lo abre juega las mismas piezas y tiene que superar ese puntaje. El desafío diario usa la fecha como semilla, así que todos juegan la misma paila ese día.

Ver `ROADMAP.md` para todo lo que falta.
