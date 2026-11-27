# Cooperativo online (etapa 1)

Archivos nuevos: `13-mmtvsgr-niveles-red.js` (tu módulo, sin cambios) y `14-coop-puente.js` (puente). Los 01-12 NO se tocaron.
`index.html` carga PeerJS (CDN) + 13 + 14 al final. `python3 build.py` los une en un solo HTML (PeerJS sigue siendo externo → hace falta internet).

## Cómo jugar
1. Abre el juego en los dos dispositivos (servidor local o el HTML de `dist/`).
2. En la pantalla de título pulsa **🌐 Online** (arriba a la izquierda).
3. Anfitrión: elige el nivel inicial → **Crear sala** → comparte el código de 5 letras.
4. Invitado: escribe el código → **Unirse**.
5. Al terminar un nivel (o al perder), solo el anfitrión avanza/reintenta tocando/Enter.

## Reglas
- El anfitrión simula enemigos, jefe, proyectiles enemigos, puertas y fuego. El invitado replica.
- Cada jugador tiene su vida, armas y monedas. El daño se calcula contra el jugador propio.
- Cámara compartida: sigue al que va más adelante.
- Game over de uno = game over de los dos (reintento en el mismo nivel). Pasar la meta uno = nivel completado para ambos.
- El progreso del modo individual (UNL/mundos) no se modifica.

## Pendiente / límites conocidos
- Los enemigos y el jefe apuntan solo al anfitrión (la IA base solo conoce a `P`); las torretas, espectros y sierras sí eligen al más cercano.
- Cajas, ladrillos e ítems son locales por jugador (cada uno obtiene los suyos).
- Sin servidor TURN propio: con algunas redes móviles estrictas PeerJS puede no conectar.
- Probado solo en simulación sin navegador (60 niveles idénticos en ambos lados, golpes, pisotones, monedas, puertas, jefe, fin de nivel). Falta probar en dos dispositivos reales.
