Scripts de captura (Playwright). Requieren `playwright-core` y un Chrome instalado (variable `chromium.launch` en `lib.mjs`).
Con el servidor en `http://localhost:3200`: `node cap-tablet.mjs framed|bare|portrait`, `node cap-desktop.mjs`, `node cap-comp.mjs`
y luego `python ../optimizar-imagenes.py`. Las rutas de salida están escritas para el equipo de desarrollo y se ajustan en cada script.
