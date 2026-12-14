# Digitalización de Procesos Vitivinícolas

**Categoría:** Digitalización industrial · Sistema multiplataforma

## Descripción
Sistema integral de digitalización de procesos productivos para el sector vitivinícola. Combina una aplicación para tablets destinada a la carga de información por parte de los operarios con una aplicación administrativa de escritorio para la gestión, visualización y descarga de planillas de producción.

## Problema
En el fraccionamiento de vino, el registro de operarios se hacía en planillas de papel, que después había que reunir, revisar y cargar.

## Solución
Cada servicio de embotellado se registra en una tablet, con firma manuscrita en pantalla, y queda disponible para la administración, que la consulta, la descarga y conserva el historial.

## Arquitectura del sistema original
- **App para tablets:** React Native (Expo). Inicio de sesión por módulo (cinco módulos), formulario con trece secciones, firma manuscrita (`react-native-signature-canvas`), borrador local y guardado en Firestore en `Modulo N/PlanillasDec`. Los clientes se leen de una colección `clientes`.
- **Administración de escritorio:** Node.js, Express y Handlebars empaquetados con Electron. Lee de Firebase (Admin SDK), agrupa las planillas por cliente y las ordena por fecha, muestra cada planilla y la descarga como PDF generado con Puppeteer.

## Funcionalidades reales (original)
Planilla con: encabezado (cliente, lugar, horarios, responsable, móvil), producción, control de producción diaria (cajas y almacenamiento), filtración (placas y cartucho), desinfección (cuatro procesos con horario), controles enológicos PCC1 (vidrio) y PCC2 (presión, O₂, vacío, torque, tapón, espacio, volumen), gastos de insumos, traslado, personal contratado por turno con total de horas, horas extras, personal que trabajó, medición de tiempos muertos y firma del responsable y de la bodega. En administración: acceso, selección de módulo, listado por cliente, vista de planilla y descarga en PDF.

## Qué aporta la versión de demostración
No cambia la lógica de negocio ni los campos de la planilla. Agrega:
- Sistema de diseño común (evolución de la paleta bordó original), tablas, estados y componentes compartidos.
- Administración: panel con indicadores y gráficos, vista de módulos, búsqueda y filtros por módulo, bodega, estado y fecha, detalle con índice de secciones, historial por mes y bodega, documento imprimible y PDF.
- Tablet: formulario por pasos con validación, controles táctiles grandes, orientación horizontal y vertical, estado de sincronización con cola sin conexión.
- Datos ficticios coherentes y almacén JSON local compartido, sin Firebase.
- Pruebas automatizadas del flujo tablet → administración.

Tecnologías agregadas: React, Vite, almacenamiento JSON local y Playwright (capturas). La empresa de servicio se reemplazó por una marca ficticia ("Altos del Sur").

## Aplicación nativa y simulación web
| Original | Demostración |
| --- | --- |
| App nativa React Native (Android) | Simulación web en un marco de tablet de 1280 × 800 / 800 × 1280 |
| Firebase Auth y Firestore | API local y archivo JSON; cuentas de demostración |
| Selectores y relojes nativos | Campos de hora y selección del navegador |
| Firma con `react-native-signature-canvas` | Firma con `<canvas>` (mouse o touch) |
| Borrador en el almacenamiento del dispositivo | Borrador en `localStorage` |
| Administración dentro de Electron | Administración en el navegador (misma lógica de vistas) |

## Material visual
`portfolio-assets/screenshots/desktop` (1920 × 1080), `screenshots/tablet/{con-marco,sin-marco,vertical}` (alta resolución, 2×) y `screenshots/integracion`. `project-cover.png` es la portada. `portfolio-assets/webp` tiene las versiones optimizadas. Todo con datos ficticios.

## Ejecutar localmente
Ver `README.md`: `npm run setup` y `npm start`; administración en `http://localhost:3200` y tablet en `http://localhost:3200/app/`.
