<div align="center">

<img src="portfolio-assets/webp/portada/project-cover.webp" alt="Plataforma administrativa de escritorio junto a la aplicación de tablet para operarios" width="100%">

# Digitalización de Procesos Vitivinícolas

**Captura, administración y trazabilidad de planillas de producción para servicios de embotellado.**

![Node.js](https://img.shields.io/badge/Node.js-20%2B-3c873a?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-18-087ea4?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![Handlebars](https://img.shields.io/badge/Handlebars-8-f0772b?logo=handlebarsdotjs&logoColor=white)
![Puppeteer](https://img.shields.io/badge/Puppeteer-PDF-40b5a4?logo=puppeteer&logoColor=white)

</div>

---

## Contenido

1. [Descripción general](#descripción-general)
2. [Problemática](#problemática)
3. [Arquitectura del sistema](#arquitectura-del-sistema)
4. [Aplicación para operarios](#aplicación-para-operarios)
5. [Plataforma administrativa](#plataforma-administrativa)
6. [Flujo operativo](#flujo-operativo)
7. [Stack tecnológico](#stack-tecnológico)
8. [Características técnicas](#características-técnicas)
9. [Instalación y ejecución](#instalación-y-ejecución)
10. [Estructura del proyecto](#estructura-del-proyecto)
11. [Galería del sistema](#galería-del-sistema)
12. [Beneficios](#beneficios)
13. [Autor](#autor)

---

## Descripción general

Sistema integral de digitalización de procesos productivos para el sector vitivinícola, diseñado para optimizar la captura, administración y trazabilidad de información relacionada con servicios de embotellado y operaciones industriales.

La solución integra una aplicación orientada a operarios mediante dispositivos táctiles y una plataforma administrativa que permite centralizar, gestionar, visualizar y exportar los registros productivos. Su arquitectura conecta las operaciones realizadas en campo con los procesos administrativos, facilitando el acceso a la información, reduciendo la dependencia de documentación física y mejorando la organización de los registros industriales.

Cada servicio de embotellado genera una **planilla de producción** con trece secciones: encabezado del servicio, producción, control de producción diaria, filtración, desinfección, controles enológicos (PCC1 y PCC2), insumos, traslado, personal contratado, horas extras, personal que trabajó, tiempos muertos y firmas. El operario la completa en la tablet, la firma en pantalla y la envía; la administración la consulta, la filtra, la imprime o la descarga en PDF.

Este repositorio es una versión modernizada e independiente del sistema original: conserva la lógica de negocio y los campos de la planilla, y rediseña ambas aplicaciones sobre un sistema de diseño común.

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Problemática

El sistema nace de una necesidad concreta de un servicio de embotellado que opera en distintas bodegas con unidades móviles de producción.

| Situación de partida | Respuesta del sistema |
| --- | --- |
| Registro de cada servicio en planillas de papel | Planilla digital con los mismos campos, completada en una tablet |
| Carga manual posterior de los datos en administración | La planilla enviada desde la tablet queda disponible sin retranscripción |
| Documentación dispersa entre operarios y oficina | Almacenamiento único, organizado por módulo y bodega |
| Dificultad para consultar servicios anteriores | Listado con búsqueda y filtros, e historial por mes y por bodega |
| Firmas y conformidades en papel | Firma manuscrita en pantalla del responsable y de la bodega, conservada en la planilla |
| Datos incompletos detectados tarde | Validación por paso antes de permitir el envío |
| Operaciones en bodegas distintas, con conectividad variable | Selección de bodega por planilla y cola de envío para registros pendientes |
| Documentos para entregar al cliente | Documento imprimible y descarga en PDF generada a partir de los datos |

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Arquitectura del sistema

Dos aplicaciones comparten un mismo servicio y un mismo almacén de datos.

```mermaid
flowchart LR
    subgraph Campo
        T["Aplicación para operarios<br/>React + Vite<br/>(tablet)"]
        Q[("Borrador y cola de envío<br/>localStorage")]
        T <--> Q
    end

    subgraph Servidor["Servidor Node.js / Express"]
        API["API de la tablet<br/>/api/*"]
        DOM["Dominio<br/>validación, totales,<br/>filtros, indicadores"]
        VIS["Vistas Handlebars<br/>administración"]
        PDF["Generación de PDF<br/>puppeteer-core"]
        API --> DOM
        VIS --> DOM
        PDF --> VIS
    end

    DB[("Almacén de datos<br/>JSON local")]

    subgraph Oficina
        A["Plataforma administrativa<br/>navegador"]
    end

    Q -- "envío de planillas" --> API
    DOM <--> DB
    A <--> VIS
    A -. "descarga" .-> PDF
```

### Componentes

| Componente | Responsabilidad |
| --- | --- |
| **Aplicación para operarios** | Identificación, selección de bodega, formulario por pasos, validación, firma y envío. Guarda un borrador local y mantiene una cola de planillas pendientes. |
| **Plataforma administrativa** | Panel de indicadores, módulos, listado y detalle de planillas, historial y documentos. Se renderiza en el servidor. |
| **Backend** | Autenticación por sesión, API de la tablet, reglas de validación y cálculo de totales. |
| **Persistencia** | Archivo JSON local compartido por ambas aplicaciones. Cada planilla se asigna al módulo que la cargó. |
| **Sincronización** | La tablet envía cada planilla con un identificador local; el servidor lo usa para no duplicarla si el envío se repite. |
| **Gestión de documentos** | Vista de documento con estilos de impresión, disponible en pantalla y como PDF. |
| **Generación de PDF** | `puppeteer-core` abre la vista del documento en un Chromium instalado y la exporta. |

### Sistema original y esta versión

| Capa | Sistema original | Esta versión |
| --- | --- | --- |
| Aplicación para operarios | React Native (Expo) | React 18 + Vite, en navegador con marco de tablet |
| Firma manuscrita | `react-native-signature-canvas` | Canvas HTML con eventos de puntero |
| Borrador local | AsyncStorage | `localStorage` |
| Aplicación administrativa | Express + Handlebars empaquetados con Electron | Express + Handlebars en el navegador |
| Persistencia | Firebase (Firestore y Admin SDK) | Almacén JSON local |
| PDF | Puppeteer | `puppeteer-core` |

Esta versión no incluye Electron, React Native ni Firebase.

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Aplicación para operarios

Aplicación diseñada para uso táctil sobre tablets de 1280 × 800 px, en orientación horizontal y vertical. Se ejecuta en el navegador dentro de un marco de dispositivo que se adapta al tamaño de la ventana (`?frame=0` la muestra sin marco y `?o=p` en vertical).

### Funcionalidades

| Área | Detalle |
| --- | --- |
| Identificación | Ingreso con la cuenta del módulo (1 a 5) y selección del operario. |
| Selección | Elección de la bodega para la que se realiza el servicio. |
| Planilla | Formulario organizado en diez pasos, con barra lateral de avance. |
| Validación | Cada paso valida antes de avanzar y detalla qué falta completar. |
| Horarios | Selectores de hora para inicio, fin y cada proceso de desinfección. |
| Maquinaria | Responsable de maquinaria y datos de filtración (placas y cartucho). |
| Desinfección | Cuatro procesos con horario de inicio y finalización. |
| Controles | PCC1 (vidrio) y PCC2 (presión, oxígeno, vacío, torque, tapón, espacio y volumen). |
| Observaciones | Campo de observaciones en insumos y traslado. |
| Firmas | Firma manuscrita del responsable del servicio y de la bodega. |
| Confirmación | Resumen previo al envío y pantalla de confirmación. |
| Sincronización | Estado de conexión, registros pendientes y envío de la cola. |
| Táctil | Controles de cantidad con botones grandes, listas nativas y segmentos de selección. |

### Pantallas

<table>
  <tr>
    <td width="50%"><img src="portfolio-assets/webp/tablet-con-marco/03-inicio.webp" alt="Inicio del operario"><br><sub><b>Inicio.</b> Acceso a nueva planilla, últimas planillas del módulo y sincronización.</sub></td>
    <td width="50%"><img src="portfolio-assets/webp/tablet-con-marco/04-seleccion-bodega.webp" alt="Selección de bodega"><br><sub><b>Selección de bodega.</b> El servicio se asocia al cliente donde se realiza la operación.</sub></td>
  </tr>
  <tr>
    <td><img src="portfolio-assets/webp/tablet-con-marco/07-produccion.webp" alt="Formulario de producción"><br><sub><b>Producción.</b> Varietal, tipo de botella y cantidades con controles táctiles de gran tamaño.</sub></td>
    <td><img src="portfolio-assets/webp/tablet-con-marco/10-desinfeccion.webp" alt="Desinfección"><br><sub><b>Desinfección.</b> Horario de inicio y fin de cada proceso del servicio.</sub></td>
  </tr>
  <tr>
    <td><img src="portfolio-assets/webp/tablet-con-marco/15-firma-trazo.webp" alt="Captura de firma"><br><sub><b>Firma.</b> Captura manuscrita en pantalla, con opción de borrar y repetir.</sub></td>
    <td><img src="portfolio-assets/webp/tablet-con-marco/20-sincronizacion.webp" alt="Sincronización"><br><sub><b>Sincronización.</b> Estado de conexión y registros pendientes de envío.</sub></td>
  </tr>
</table>

<p align="center"><img src="portfolio-assets/webp/tablet-vertical/07-produccion.webp" alt="Formulario de producción en orientación vertical" width="320"><br><sub>Misma pantalla en orientación vertical (800 × 1280 px).</sub></p>

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Plataforma administrativa

Aplicación de escritorio renderizada en el servidor, optimizada para pantallas de 1920 × 1080 px. Acceso protegido por sesión.

### Funcionalidades

| Área | Detalle |
| --- | --- |
| Panel | Indicadores del período, producción por día, por módulo y por bodega, y actividad reciente. |
| Módulos | Los cinco módulos de producción con su unidad móvil, planillas, producción y última actividad. |
| Planillas | Listado con fecha, módulo, bodega, varietales, botellas, horas y estado. |
| Búsqueda y filtros | Texto libre, módulo, bodega, estado y rango de fechas. |
| Historial | Producción por mes y por bodega, y registro de las sincronizaciones de las tablets. |
| Detalle | Planilla completa con índice de secciones: información, producción, filtración, desinfección, controles, insumos, personal, horas, tiempos muertos y firmas. |
| Firmas y conformidad | Visualización de las firmas capturadas y registro de la conformidad de la bodega cuando falta. |
| Documentos | Vista imprimible y descarga en PDF de cada planilla. |

### Pantallas

<table>
  <tr>
    <td width="50%"><img src="portfolio-assets/webp/desktop/02-panel.webp" alt="Panel de administración"><br><sub><b>Panel.</b> Indicadores y evolución de la producción.</sub></td>
    <td width="50%"><img src="portfolio-assets/webp/desktop/04-planillas.webp" alt="Listado de planillas"><br><sub><b>Planillas.</b> Listado con estado y acciones para ver o descargar.</sub></td>
  </tr>
  <tr>
    <td><img src="portfolio-assets/webp/desktop/05-busqueda-filtros.webp" alt="Búsqueda y filtros"><br><sub><b>Búsqueda y filtros.</b> Consulta por módulo, estado y fechas.</sub></td>
    <td><img src="portfolio-assets/webp/desktop/06-planilla-informacion.webp" alt="Detalle de planilla"><br><sub><b>Detalle.</b> Información general, producción y control diario.</sub></td>
  </tr>
  <tr>
    <td><img src="portfolio-assets/webp/desktop/08-planilla-desinfeccion.webp" alt="Desinfección y controles"><br><sub><b>Desinfección y controles.</b> Procesos y mediciones PCC1 y PCC2.</sub></td>
    <td><img src="portfolio-assets/webp/desktop/13-documento-descargable.webp" alt="Documento descargable"><br><sub><b>Documento.</b> Vista imprimible, base del PDF.</sub></td>
  </tr>
</table>

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Flujo operativo

```mermaid
flowchart LR
    A["Operario<br/>inicia sesión"] --> B["Registro de<br/>producción"]
    B --> C{"Validación<br/>de datos"}
    C -- "faltan datos" --> B
    C -- "completo" --> D["Firma y<br/>conformidad"]
    D --> E["Sincronización"]
    E --> F[("Almacenamiento")]
    F --> G["Administración"]
    G --> H["Exportación<br/>de documentación"]
```

| Etapa | Descripción |
| --- | --- |
| Operario | Inicia sesión con la cuenta de su módulo, elige su nombre y la bodega del servicio. |
| Registro de producción | Completa los pasos de la planilla. El borrador se guarda localmente en cada cambio. |
| Validación de datos | Cada paso comprueba los campos obligatorios y coherencias básicas; el envío no avanza con datos incompletos. |
| Firma y conformidad | El responsable y la bodega firman en pantalla. |
| Sincronización | La planilla se envía al servidor. Sin conexión queda en cola y se envía al restablecerse. Un identificador local evita duplicados. |
| Almacenamiento | El servidor valida de nuevo, calcula totales y guarda la planilla en su módulo. |
| Administración | La planilla aparece en el listado y el historial, con su detalle y sus firmas. |
| Exportación | Se imprime o se descarga como PDF. |

<p align="center"><img src="portfolio-assets/webp/integracion/01-tablet-a-administracion.webp" alt="Planilla enviada desde la tablet y visible en administración" width="90%"><br><sub>Una planilla cargada en la tablet aparece primera en el listado de administración.</sub></p>

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Stack tecnológico

| Categoría | Tecnología | Responsabilidad |
| --- | --- | --- |
| Frontend (tablet) | React 18 | Interfaz de la aplicación para operarios: formulario por pasos, estado y componentes reutilizables. |
| | Vite 6 | Compilación y empaquetado de la tablet. |
| | CSS con container queries | Adaptación entre orientación horizontal y vertical dentro del marco del dispositivo. |
| Frontend (administración) | Handlebars | Vistas renderizadas en el servidor. |
| | CSS propio y SVG | Sistema de diseño compartido, tablas, estados y gráficos de barras generados en el servidor. |
| | Barlow (`@fontsource`) | Tipografía servida localmente. |
| Backend | Node.js 20+ | Entorno de ejecución, con módulos ES. |
| | Express 4 | Rutas de administración y API de la tablet. |
| | express-session | Sesión de la administración. |
| Aplicaciones multiplataforma | Marco de dispositivo web | Simulación de la tablet en el navegador, en 1280 × 800 y 800 × 1280. |
| Persistencia | Archivo JSON local | Almacén de planillas, operarios y eventos de sincronización. |
| | `localStorage` | Borrador y cola de envío en la tablet. |
| Generación de documentación | puppeteer-core | Exportación del documento de la planilla a PDF con un Chromium instalado. |
| Herramientas de desarrollo | npm | Gestión de dependencias y scripts. |
| | Playwright (`playwright-core`) | Captura de las imágenes de documentación, en `scripts/capture`. |
| Testing | `node:test` | Pruebas automatizadas de dominio y de integración. |

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Características técnicas

- **Arquitectura modular.** `server/` separa dominio (`domain.js`), persistencia (`store.js`), generación de datos (`seed.js`), gráficos (`charts.js`), PDF (`pdf.js`) y rutas (`index.js`).
- **Separación de responsabilidades.** Las reglas de validación y los cálculos viven en el dominio y se aplican tanto en la API como en la administración; la tablet valida por paso y el servidor vuelve a validar.
- **Componentes reutilizables.** Campos, selectores de hora, controles numéricos, segmentos, bloques y tablas de filas en `tablet/src/ui.jsx`; vistas parciales de Handlebars en la administración.
- **Validación de formularios.** Mensajes por campo y bloqueo del avance en cada paso; el servidor responde `422` ante una planilla inválida.
- **Gestión de estados.** Estado de la planilla en React y borrador persistido en `localStorage`.
- **Persistencia.** Almacén JSON compartido, con datos de ejemplo reproducibles mediante un generador con semilla fija.
- **Sincronización de registros pendientes.** Cola local de planillas, modo sin conexión simulado y envío idempotente por identificador local.
- **Diseño responsive.** Tablet en dos orientaciones mediante container queries.
- **Interfaces táctiles.** Objetivos de toque grandes, controles de cantidad con botones y firma con eventos de puntero.
- **Generación dinámica de documentos.** El documento y el PDF se construyen a partir de los datos de cada planilla.
- **Gestión de errores.** Mensajes de validación, respuestas HTTP explícitas y aviso cuando no hay un Chromium disponible para el PDF.
- **Pruebas automatizadas.** Seis pruebas: coherencia de los datos, validación de planillas incompletas, acceso a administración con sesión, rechazo de credenciales en la tablet, flujo tablet → administración sin duplicados y rechazo de planillas inválidas.

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Instalación y ejecución

### Requisitos previos

- Node.js 20 o superior y npm.
- Chrome, Edge o Chromium instalado, solo para descargar PDF.

### Pasos

```powershell
git clone https://github.com/nm1davi/vitivinicola-digitalizacion-demo.git
cd vitivinicola-digitalizacion-demo
npm run setup
npm start
```

`npm run setup` instala las dependencias de la raíz y de la tablet, y compila la tablet en `server/public/app`. No requiere archivos `.env` ni servicios externos.

### Accesos

| Aplicación | URL | Usuario | Contraseña |
| --- | --- | --- | --- |
| Plataforma administrativa | `http://localhost:3200` | `admin` | `demo1234` |
| Aplicación para operarios | `http://localhost:3200/app/` | `modulo1` a `modulo5` | `demo1234` |

Parámetros de la tablet: `?frame=0` sin marco, `?o=p` orientación vertical.

### Configuración

| Variable | Uso | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto del servidor | `3200` |
| `CHROME_PATH` | Ruta del navegador para generar PDF | detección automática de Chrome o Edge |
| `DEMO_DATA_FILE` | Ruta del archivo de datos | `data/demo.json` |

```powershell
$env:PORT = 4000; npm start
```

### Comandos disponibles

| Comando | Acción |
| --- | --- |
| `npm start` | Inicia el servidor |
| `npm run dev` | Inicia el servidor con recarga al cambiar archivos |
| `npm run build` | Compila la tablet |
| `npm run seed` | Regenera los datos de ejemplo |
| `npm test` | Ejecuta las pruebas |

### PDF

Con el servidor en marcha, desde el detalle de una planilla se descarga el PDF, o directamente en `/planillas/<id>/pdf` con la sesión iniciada. Si no se detecta un navegador, definir `CHROME_PATH`.

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Estructura del proyecto

```text
.
├── server/                  Servicio Node.js
│   ├── index.js             Rutas de administración y API de la tablet
│   ├── domain.js            Validación, totales, filtros e indicadores
│   ├── store.js             Persistencia en JSON
│   ├── seed.js              Generador de datos de ejemplo
│   ├── charts.js            Gráficos SVG
│   ├── pdf.js               Exportación a PDF
│   ├── views/               Vistas y parciales Handlebars
│   └── public/              Estilos, scripts y tablet compilada
├── tablet/                  Aplicación para operarios (React + Vite)
│   └── src/                 Pantallas, pasos del formulario, firma y componentes
├── shared/ds.css            Sistema de diseño común
├── test/                    Pruebas automatizadas
├── scripts/                 Datos, optimización de imágenes y capturas
└── portfolio-assets/        Capturas y portada
```

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Galería del sistema

<table>
  <tr>
    <td width="50%"><img src="portfolio-assets/webp/desktop/03-modulos.webp" alt="Módulos de producción"><br><sub><b>Módulos de producción.</b></sub></td>
    <td width="50%"><img src="portfolio-assets/webp/desktop/11-planilla-firmas.webp" alt="Personal, horas y firmas"><br><sub><b>Personal, horas y firmas de la planilla.</b></sub></td>
  </tr>
  <tr>
    <td><img src="portfolio-assets/webp/desktop/12-historial.webp" alt="Historial"><br><sub><b>Historial por mes y bodega.</b></sub></td>
    <td><img src="portfolio-assets/webp/tablet-con-marco/19-historial.webp" alt="Historial en la tablet"><br><sub><b>Historial de planillas en la tablet.</b></sub></td>
  </tr>
  <tr>
    <td><img src="portfolio-assets/webp/tablet-con-marco/18-confirmacion.webp" alt="Confirmación"><br><sub><b>Confirmación de envío.</b></sub></td>
    <td><img src="portfolio-assets/webp/integracion/02-firmas.webp" alt="Firma capturada y visible en administración"><br><sub><b>La firma capturada se conserva en la planilla.</b></sub></td>
  </tr>
</table>

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Beneficios

- **Documentación industrial digital.** La planilla deja de depender del papel y conserva sus campos.
- **Información centralizada.** Un único almacén reúne los registros de todos los módulos y bodegas.
- **Menos tareas manuales.** Los datos cargados en campo no se vuelven a transcribir en la oficina.
- **Trazabilidad.** Cada planilla guarda fecha, módulo, bodega, operario, controles y firmas.
- **Consulta histórica.** Búsqueda, filtros e historial por mes y por bodega.
- **Procesos administrativos más ordenados.** Revisión, impresión y descarga desde un mismo lugar.
- **Integración campo y oficina.** Lo que se registra en la tablet se ve en administración con su firma.

<p align="right"><a href="#contenido">Volver al índice</a></p>

---

## Autor

**Nicolás Davi**
Desarrollador Full Stack · Automatización e Inteligencia Artificial

[GitHub](https://github.com/nm1davi) · [Portfolio](https://portfolio-dun-seven-zlz1oogsgp.vercel.app/)

---

<sub>Por motivos de confidencialidad, esta versión utiliza datos locales independientes y no contiene información operativa de clientes ni credenciales de producción.</sub>
