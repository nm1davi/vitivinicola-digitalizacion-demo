# Digitalización de procesos vitivinícolas (versión de demostración)

Modernización de un sistema real de planillas de producción para servicios de embotellado: una **aplicación de administración de escritorio** y una **tablet para operarios**, compartiendo los mismos datos. Todo es ficticio: bodegas, operarios, módulos, producción y firmas. No hay conexión con Firebase ni con ningún servicio externo.

| Pieza | Qué es | Tecnología |
| --- | --- | --- |
| Administración | Panel, módulos, planillas (búsqueda, filtros, detalle), historial, documento descargable y PDF | Node.js, Express, Handlebars, CSS |
| Tablet | Simulador web con marco de dispositivo (1280 × 800 y 800 × 1280), formulario por pasos, firma en pantalla, cola de sincronización | React 18, Vite |
| Datos | Almacén JSON local compartido, con datos de demostración reproducibles | Node.js |

## Ejecutar

Requisitos: Node.js 20 o superior. Para descargar el PDF hace falta Chrome, Edge o Chromium (se puede indicar con `CHROME_PATH`).

```powershell
npm run setup   # instala dependencias y compila la tablet
npm start       # http://localhost:3200
```

- Administración: `http://localhost:3200` (usuario `admin`, contraseña `demo1234`).
- Tablet: `http://localhost:3200/app/` (usuarios `modulo1` a `modulo5`, contraseña `demo1234`). Con `?frame=0` se muestra sin marco y con `?o=p` en vertical.
- `npm run seed` regenera los datos de demostración. `npm test` ejecuta las pruebas.
- `PORT` cambia el puerto.

## Flujo de demostración

1. En la tablet: iniciar sesión con un módulo, elegir operario, "Nueva planilla", elegir bodega y completar los diez pasos (cada uno valida antes de avanzar).
2. Firmar con el mouse o el dedo, revisar y enviar. Sin conexión (interruptor en Sincronización) la planilla queda en cola y se envía al sincronizar.
3. En administración, la planilla aparece primera en **Planillas**; se puede ver, imprimir o descargar en PDF, y completar la conformidad de la bodega si falta.

## Estructura

```
server/     Express, vistas Handlebars, dominio, almacén JSON, generador de datos
tablet/     App React (Vite); compila a server/public/app
shared/     Sistema de diseño (ds.css) usado por ambas aplicaciones
test/       Pruebas con node:test
scripts/    Datos, optimización de imágenes y capturas
portfolio-assets/   Capturas, portada y documentación para el portfolio
```
