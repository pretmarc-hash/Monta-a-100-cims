# 100 Cims – El nostre camí

App privada de Marc y Lara para el reto de los 100 Cims de la FEEC. Todo (excursiones, fotos, tracks) se guarda **solo en el móvil** y funciona sin conexión.

## Cómo publicarla (una sola vez, ~10 minutos)

1. Entra en **github.com** → botón **New** (nuevo repositorio). Nombre: `100-cims`. Déjalo en **Public** (GitHub Pages gratis lo necesita; vuestros datos NO se suben nunca, solo el código de la app). Pulsa **Create repository**.
2. En el repositorio vacío pulsa **uploading an existing file** y arrastra **todo el contenido** de esta carpeta (incluida la carpeta `.github`). Pulsa **Commit changes**.
   - Si al arrastrar no aparece la carpeta `.github` (en algunos ordenadores está oculta), créala a mano: **Add file → Create new file**, escribe como nombre `.github/workflows/publicar.yml` y pega dentro el contenido de ese archivo.
3. Ve a **Settings → Pages** y en **Source** elige **GitHub Actions**.
4. Ve a la pestaña **Actions**. Verás «Publicar app» en marcha. La primera vez tarda unos **15–20 minutos** porque descarga el catálogo oficial de las cimas de feec.cat. Cuando salga en verde ✓, la dirección de la app aparece en **Settings → Pages** (algo como `https://tu-usuario.github.io/100-cims/`).
5. Abre esa dirección en **Chrome del móvil Android** → menú ⋮ → **Añadir a pantalla de inicio / Instalar aplicación**. Ya la tienes como una app más.

Si el paso 4 sale en rojo ✗, abre el error y pásamelo: lo más probable es que la web de la FEEC haya cambiado o haya bloqueado la descarga.

## Actualizar la app

Cuando te pase archivos nuevos, súbelos igual (Add file → Upload files) sobrescribiendo los anteriores. Se publica sola en 1–2 minutos y el móvil se actualiza al abrir la app. **Tus datos no se tocan.**

Para volver a descargar el catálogo de la FEEC (si añaden o cambian cimas): Actions → Publicar app → **Run workflow** → marca «Volver a descargar el catálogo».

## Importante

- **Copias de seguridad:** como todo vive en el móvil, haz de vez en cuando *Inicio → ⚙ → Descargar copia completa* y guarda el .zip en Drive. Con *Restaurar una copia* lo recuperas en otro móvil.
- **Mapas sin conexión:** antes de salir, en la ficha de la cima pulsa *Descargar mapa de la zona*.
- **GPS:** graba sin cobertura, pero mantén la pantalla encendida (la app lo hace sola mientras graba). Si se bloquea la pantalla, Chrome deja de recibir la posición.
- **El tiempo** necesita internet; se guarda la última previsión consultada.

## Fuentes de datos

- Cimas: fichas oficiales de feec.cat (nombre, comarca, altitud, coordenadas, foto). Municipio calculado con OpenStreetMap Nominatim. Zona según la comarca.
- Mapa: © ICGC (CC BY) y © OpenStreetMap.
- Tiempo: Open-Meteo (CC BY 4.0), ajustado a la altitud de cada cima.
