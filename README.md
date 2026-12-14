# Gestor Documental — Escuela Básica G-733 Chorombo Bajo

**Desarrollo Frontend · Evaluación Sumativa Unidad 3 · Instituto Profesional San Sebastián**

## 1. Contexto y objetivo

La Escuela Básica G-733 Chorombo Bajo, de la comuna de María Pinto, necesita centralizar el manejo de documentación del equipo directivo. El proceso actual es manual y se busca facilitar la consulta y organización de los documentos sin requerir una infraestructura costosa.

Se implementó una interfaz de gestión para registros de **memos, oficios, citaciones de apoderados, acuerdos de apoderados, reuniones comunales y permisos administrativos**. Permite listar, consultar detalles, crear, editar, eliminar, buscar y filtrar registros.

El sistema utiliza **datos ficticios**. La API incluida es **simulada y local**; no está conectada con el Backend institucional ni permite adjuntar archivos todavía. No debe utilizarse para almacenar antecedentes reales de estudiantes o funcionarios.

## 2. Tecnologías y decisiones

- **Vue.js 3.5.13:** framework utilizado para construir la interfaz mediante componentes, propiedades, eventos y estado reactivo. Se distribuye en `app/vendor/` para facilitar la ejecución sin conexión.
- **HTML5 y CSS3:** diseño adaptable y estructura semántica.
- **JavaScript:** lógica de interacción y consumo de la API mediante `fetch`.
- **Node.js 18 o superior:** servidor local para servir los archivos y responder los endpoints de prueba. No utiliza paquetes externos.
- **JSON:** persistencia local de registros sintéticos.
- **Git y GitHub:** control de versiones para el proyecto.

**Framework de la asignatura:** la pauta indica utilizar el framework definido por el docente, pero no menciona cuál. Se empleó Vue 3 como elección técnica, en coherencia con los frameworks estudiados en el Apunte N.º 03. Esta elección debe contrastarse con las indicaciones particulares del curso antes de la entrega.

## 3. Instalación y ejecución

1. Instalar Node.js 18 o superior, si no se encuentra instalado.
2. Descomprimir el ZIP y abrir la carpeta del proyecto.
3. Abrir PowerShell o la terminal en esa carpeta.
4. Ejecutar:

   ```powershell
   node servidor.js
   ```

5. Ingresar en el navegador a **http://127.0.0.1:4173**.

No es necesario ejecutar `npm install`. El archivo de Vue está integrado localmente y el servidor solo utiliza módulos incluidos en Node.js.

También se puede ejecutar `npm start`. Para ejecutar las pruebas de endpoints: `npm test`.

**Importante:** no abrir `app/index.html` haciendo doble clic. La página consume URLs `/api/` que necesitan el servidor de prueba.

**Configuración:** el puerto predeterminado es `4173`. Para utilizar otro puerto, definir la variable `PUERTO` antes de iniciar. Ejemplo de PowerShell: `$env:PUERTO=4200; node servidor.js`.

La aplicación se publica solo en `127.0.0.1`. No requiere credenciales y está destinada exclusivamente a una demostración local. Al iniciar por primera vez, el servidor crea `api/datos/documentos.json` a partir de `api/datos/documentos_iniciales.json`. La copia mutable se excluye del repositorio mediante `.gitignore`.

## 4. Estructura del proyecto

```text
Gestor-Documental-Chorombo/
├── app/
│   ├── index.html
│   ├── app.js                  # Coordinación de datos y eventos
│   ├── componentes/
│   │   └── componentes.js     # Componentes reutilizables de Vue
│   ├── servicios/
│   │   └── documentos.js      # Solicitudes HTTP centralizadas
│   ├── estilos/
│   │   └── estilos.css
│   └── vendor/
│       ├── vue.global.js      # Vue 3.5.13 local
│       └── LICENCIA_VUE.txt
├── api/datos/
│   ├── documentos_iniciales.json
│   └── tipos.json
├── pruebas/
│   ├── api.test.js
│   ├── pruebas_navegador.py
│   └── medir_optimizaciones.py
├── evidencias/
├── servidor.js
├── package.json
├── .env.ejemplo
└── README.md
```

## 5. Componentes y responsabilidades

| Componente | Información que recibe | Responsabilidad y relación |
|---|---|---|
| `BarraNavegacion` | Total de resultados | Identifica la aplicación y su contexto. |
| `PanelIndicadores` | Total, tipos y carga | Presenta cifras informativas del listado. |
| `FiltrosDocumentos` | Búsqueda, tipo, lista de tipos | Emite eventos de búsqueda, filtro y creación hacia `app.js`. |
| `TablaDocumentos` | Documentos, tipos y estado de carga | Dibuja filas y emite eventos para ver, editar o eliminar. |
| `PaginacionDocumentos` | Página, total de páginas, total | Permite avanzar o retroceder páginas. |
| `DetalleDocumento` | Documento, tipos, carga, apertura | Presenta la ficha y permite iniciar la edición. |
| `FormularioDocumento` | Documento opcional, tipos, carga, errores | Reutiliza el mismo formulario para crear y editar; valida entradas. |
| `ConfirmacionEliminar` | Documento, apertura, estado | Solicita confirmación antes de eliminar. |
| `AvisoEstado` | Tipo y texto de aviso | Comunica éxitos y errores de manera accesible. |

`app.js` coordina estos componentes, conserva el estado y llama a `servicio_documentos`, que centraliza el acceso a la API. Los componentes visuales **no realizan solicitudes HTTP directamente**. Esta separación permite modificar el contrato de comunicación sin rehacer la tabla, los filtros ni los formularios.

## 6. Endpoints consumidos

Prefijo base: `/api`. Todas las solicitudes se realizan con `fetch`. Para operaciones de escritura, el cuerpo y la respuesta son JSON.

| Método | URL | Propósito | Envía | Recibe |
|---|---|---|---|---|
| GET | `/api/tipos-documento` | Obtener categorías | Sin cuerpo | Arreglo `{id,nombre}` |
| GET | `/api/documentos` | Listar, buscar, filtrar y paginar | Query: `buscar`, `tipo_id`, `pagina` | `{datos,total,pagina,limite,total_paginas}` |
| GET | `/api/documentos/{id}` | Consultar un registro | Identificador URL | Objeto de documento |
| POST | `/api/documentos` | Crear registro | Título, tipo, fecha, referencia, descripción | Documento creado, HTTP 201 |
| PUT | `/api/documentos/{id}` | Reemplazar registro | Campos completos del registro | Documento actualizado, HTTP 200 |
| PATCH | `/api/documentos/{id}` | Actualizar campos seleccionados | Campos parciales | Documento actualizado, HTTP 200 |
| DELETE | `/api/documentos/{id}` | Eliminar registro | Identificador URL | HTTP 204 sin cuerpo |

Ejemplo de cuerpo JSON:

```json
{
  "titulo": "Coordinación de recursos pedagógicos",
  "tipo_id": 1,
  "fecha": "2026-12-10",
  "referencia": "MEM-EJEMPLO",
  "descripcion": "Documento ficticio para la demostración de la interfaz."
}
```

- `200`: consulta o edición exitosa.
- `201`: creación exitosa.
- `204`: eliminación exitosa.
- `400`: JSON mal formado.
- `404`: documento inexistente.
- `422`: datos que no cumplen las reglas de validación.
- `500`: error interno, con mensaje genérico y sin información técnica sensible.

La API simulada documenta un **contrato propuesto** basado en las seis operaciones indicadas en la evaluación. La estructura definitiva de campos, filtros y respuestas tendrá que contrastarse con la API entregada en Desarrollo Backend antes de afirmar compatibilidad de integración. En particular, el filtro y la paginación se implementaron como extensiones de `GET /api/documentos`.

## 7. Buenas prácticas aplicadas al proyecto

| Práctica | Propósito | Aplicación / evidencia |
|---|---|---|
| 1. Nombres descriptivos | Mejorar lectura y mantenimiento | `cargar_documentos`, `confirmar_eliminacion`, `tipo_id` en `app.js`. |
| 2. Separación de responsabilidades | Evitar mezclar interfaz y comunicaciones | `componentes.js` frente a `servicios/documentos.js`. |
| 3. Reutilización de componentes | Mantener diseño y comportamiento | `FormularioDocumento` funciona para crear y editar. |
| 4. Estado reactivo centralizado | Mantener datos y vista sincronizados | Estado de `documentos`, `buscar`, `pagina`, `cargando` en `app.js`. |
| 5. Validación doble | Rechazar valores incompletos | `FormularioDocumento.validar()` y `servidor.js::validar_documento()`. |
| 6. Manejo de errores | Informar sin revelar rutas internas | `solicitar()` transforma errores HTTP en avisos claros. |
| 7. Accesibilidad semántica | Mejorar navegación y comprensión | `<main>`, `<table>`, `<label>`, `aria-invalid`, `<dialog>`. |
| 8. Diseño responsivo | Facilitar trabajo en distintos equipos | `@media` y filas móviles en tarjetas en `estilos.css`. |
| 9. Eficiencia de solicitudes | Evitar trabajo innecesario | Espera de 300 ms y `AbortController` para búsqueda. |
| 10. Paginación | Reducir cantidad de registros dibujados | Máximo 8 filas por página en `servidor.js`. |
| 11. Tratamiento seguro del contenido | Evitar ejecutar texto de la API | Interpolación `{{ }}` de Vue, sin `v-html` ni inserciones HTML directas. |
| 12. Control de versiones | Conservar historial del trabajo | `.gitignore`, propuestas de commits y organización GitHub. |

## 8. Accesibilidad y usabilidad

Criterios aplicados a partir de WCAG 2.1: navegación por teclado, nombres accesibles de botones, asociación de etiquetas y campos, errores identificados mediante `aria-invalid` y `aria-describedby`, contraste, diseño adaptable y reducción de animaciones según preferencias del sistema.

**Prueba técnica reproducible:** en Chromium se verificó que la ventana de detalle se cierra con la tecla Escape y que el diseño no desborda horizontalmente a 390 y 768 px. Se detectó que una tabla con ancho mínimo impedía acceder cómodamente a las acciones desde móvil. Se reemplazó su presentación móvil por tarjetas, conservando las acciones y la información relevante. Las capturas `10_movil_antes.png` y `10_vista_movil.png` documentan la corrección.

**Prueba con una persona externa:** debe realizarse con una persona real; no se atribuyen comentarios ni resultados ficticios a un usuario. En `PRUEBA_USABILIDAD_POR_REALIZAR.md` está el procedimiento y la tabla para registrar la observación y la mejora posterior.

## 9. Dos optimizaciones comprobables

### 9.1 Espera de búsqueda y cancelación de consultas

- **Situación inicial de referencia:** una consulta HTTP por cada carácter puede generar peticiones redundantes y respuestas fuera de orden.
- **Cambio aplicado:** espera de 300 ms después de la última entrada, más `AbortController` y contador de consulta.
- **Comprobación:** al ingresar 12 caracteres con separación de 30 ms se observó **una solicitud de listado**. Sin la espera, 12 solicitudes serían posibles, pero ese número es una comparación teórica, no una medición del código previo.
- **Ubicación:** `app/app.js`, funciones `cambiar_busqueda` y `cargar_documentos`.

### 9.2 Paginación en el servidor

- **Situación inicial de referencia:** cargar y dibujar todos los registros aumenta el costo de las tablas cuando el volumen crece.
- **Cambio aplicado:** ocho resultados por página y navegación entre páginas.
- **Comprobación:** con 12 registros ficticios, la página inicial renderiza **8 filas**, y la segunda reúne los cuatro registros restantes.
- **Ubicación:** `servidor.js`, ruta GET de documentos, y `PaginacionDocumentos`.

El archivo `evidencias/metricas_optimizacion.json` guarda estas observaciones y el método utilizado. No se atribuyen mejoras de tiempo de carga que no fueron medidas.

## 10. Problema técnico resuelto

**Problema:** en móvil la tabla conservaba un ancho mínimo y exigía desplazarse lateralmente para encontrar las acciones de editar y eliminar.

**Causa:** los cinco campos de una fila mantenían una distribución de escritorio en un contenedor de 390 px.

**Alternativas:** (a) conservar desplazamiento horizontal con aviso; (b) ocultar columnas; (c) reorganizar cada registro en una tarjeta. Se eligió (c) para que fecha, tipo, referencia y acciones permanecieran visibles sin desplazamiento horizontal.

**Corrección:** regla `@media (max-width:650px)` al final de `app/estilos/estilos.css`. Se mantuvieron los datos y los eventos de cada acción sin duplicar la lógica JavaScript. La prueba de 390 px se repitió correctamente.

**Aprendizaje:** adaptar una tabla no solo consiste en reducir tamaños; también implica revisar el recorrido del usuario y el acceso a acciones clave.

## 11. Seguridad y límites

| Medida | Riesgo reducido |
|---|---|
| Validación en la interfaz y en el servidor de prueba | Entradas incompletas, malformadas o fuera de rango. |
| Renderizado de texto con interpolaciones de Vue | Inyección de HTML en título y descripción. |
| Mensajes de error genéricos para fallas internas | Exposición de detalles técnicos del servidor. |
| Restricción del tamaño de solicitudes JSON | Cuerpos excesivos que afecten la aplicación de prueba. |
| Servidor ligado a `127.0.0.1` y datos de demostración | Exposición pública accidental de registros. |
| Sin credenciales ni claves en el repositorio | Filtración de secretos en el código. |
| Encabezados `nosniff`, `DENY` y `no-referrer` | Interpretación incorrecta de recursos, incrustación y fugas por referer. |

**Limitaciones importantes:** no existe autenticación, autorización por roles, auditoría institucional, cifrado de documentos ni subida de archivos. Estos controles son indispensables antes de usar datos reales. Las validaciones del navegador no reemplazan las de un backend de producción. Vue se ejecuta con compilación de plantillas en el navegador para simplificar la entrega académica; una versión productiva debería compilarse en el proceso de construcción y adoptar una política CSP más restrictiva.

## 12. Pruebas, evidencias y verificación

- `npm test`: pruebas HTTP de tipos, listado, búsqueda, error 404, validación 422, POST 201, GET detalle, PUT, PATCH y DELETE 204.
- `pruebas/pruebas_navegador.py`: pruebas automatizadas con Chromium y Playwright, que pueden ejecutarse en un entorno de desarrollo donde estas herramientas ya estén instaladas. Usa los archivos Vue locales y enruta las respuestas desde el servidor Node debido a restricciones del navegador de pruebas.
- `pruebas/medir_optimizaciones.py`: cuantifica número de solicitudes al escribir y cantidad de filas dibujadas.
- `evidencias/`: capturas reales del navegador, resultados de las pruebas en JSON y comparaciones móvil antes/después.

Resultados obtenidos en el entorno de desarrollo: **10 pruebas HTTP del contrato y 13 comprobaciones de navegador**, sin errores JavaScript detectados. Estos resultados se registraron con datos ficticios. Deben reproducirse en el equipo de entrega cuando corresponda.

## 13. Git, GitHub y participación

Se recomienda crear un repositorio `DesarrolloFrontendEV3` y subir el contenido sin archivos personales ni `.env`. Historial de commits sugerido para construir el repositorio desde cambios reales:

1. `Agregar estructura inicial y servidor local de prueba`
2. `Implementar componentes y listado de documentos`
3. `Incorporar formulario, validaciones y endpoints`
4. `Mejorar visualización móvil y pruebas de accesibilidad`
5. `Documentar optimizaciones y evidencias`

No se han creado commits ni pull requests automáticamente y **no se afirma colaboración de personas que no hayan participado**. Si la evaluación se realiza en equipo, registrar quién desarrolló y revisó cada parte, y conservar las ramas y PR efectivamente utilizados.

## 14. Demostración y difusión

Guion sugerido de demostración de 3 a 5 minutos:

1. Presentar el problema y el contexto de la escuela.
2. Mostrar la lista, los seis tipos, búsqueda y filtros.
3. Consultar detalle de un registro y cerrarlo con Escape.
4. Registrar un documento ficticio, editarlo y eliminarlo con confirmación.
5. Mostrar en el panel de red las solicitudes `GET`, `POST`, `PUT` y `DELETE`.
6. Revisar el proyecto: componentes de Vue, servicio HTTP y validaciones.
7. Mostrar la vista móvil, el problema corregido y las dos optimizaciones.
8. Explicar que los datos son simulados y que el contrato se verificará con Backend.

## 15. Retrospectiva y mejora continua

| Situación | Mejora propuesta | Prioridad | Responsable propuesto | Acción |
|---|---|---|---|---|
| Tabla extensa en móvil | Convertir las filas en tarjetas | Alta | Desarrollo Frontend | **Aplicada**; contrastar capturas antes/después. |
| Integración pendiente con API real | Alinear campos, respuestas y validación con Backend | Alta | Frontend + Backend | Comparar contratos y realizar prueba de integración. |
| Datos institucionales requieren resguardo | Agregar inicio de sesión, permisos y registro de cambios | Alta | Equipo técnico | Definir roles junto a la escuela antes de producción. |
| Crecimiento de registros | Ampliar filtros y paginación | Media | Desarrollo Frontend | Probar con datos de mayor volumen y medir tiempos. |

La prioridad de la primera mejora se determinó considerando su efecto directo sobre la navegación en celulares y su costo acotado. Las responsabilidades son **propuestas**, no asignaciones confirmadas a integrantes externos.

## 16. Referencias

- Instituto Profesional San Sebastián. (2026). *Evaluación Unidad 3 Desarrollo Frontend VcM*. Material de la asignatura.
- Instituto Profesional San Sebastián. (2026). *Rúbrica Evaluación Unidad 3 Desarrollo Frontend VcM*. Material de la asignatura.
- Instituto Profesional San Sebastián. (2025). *Apunte N.º 03: Desarrollando una aplicación usando framework*.
- Escuela Básica G-733 Chorombo Bajo. *Ficha VcM Actor Externo*, entregada por la asignatura.
- Vue.js. *Documentación oficial*. https://vuejs.org/
- W3C. *Web Content Accessibility Guidelines 2.1*. https://www.w3.org/TR/WCAG21/

## 17. Declaración del uso de inteligencia artificial

Se utilizó ChatGPT como herramienta de apoyo en el análisis de los requisitos, la planificación de componentes, la elaboración y revisión del código, la preparación de pruebas automatizadas y la redacción de documentación. Las decisiones implementadas y los resultados técnicos se registraron a partir de las comprobaciones realizadas sobre el proyecto. Las actividades que requieren participación externa, revisión del docente o integración con el Backend real no se presentan como ejecutadas.

## 18. Correspondencia con los 13 indicadores de la rúbrica

| Indicador (puntos máximos) | Evidencia del proyecto | Estado verificable |
|---|---|---|
| 1. Componentes (8) | Apartado 5, `componentes.js` | Implementado |
| 2. Problema técnico (8) | Apartado 10, capturas móviles antes/después | Corregido y comprobado |
| 3. Accesibilidad y usabilidad (8) | Apartado 8, teclado y móvil | Técnicamente revisado; prueba externa pendiente |
| 4. Despliegue e integración (8) | Apartado 3, servidor HTTP y API local | Reproducible localmente; publicación externa pendiente |
| 5. Buenas prácticas (7) | Apartado 7, doce prácticas con ubicación | Documentado |
| 6. Control de versiones (8) | Apartado 13, `.gitignore` y estrategia | Publicación y participación real pendientes |
| 7. Interfaz centrada en el usuario (8) | Capturas, flujos CRUD y formulario de prueba | Flujos comprobados; opinión externa pendiente |
| 8. Optimización (8) | Apartado 9, `metricas_optimizacion.json` | Dos acciones verificadas |
| 9. Framework (8) | Vue local, componentes, reactividad y eventos | Implementado, sujeto a confirmar framework docente |
| 10. Endpoints (8) | Apartado 6, pruebas HTTP | Seis operaciones con API simulada; integración real pendiente |
| 11. Seguridad (8) | Apartado 11 y validaciones | Controles de demostración; no apto para producción |
| 12. Documentación y difusión (7) | README, guion y evidencias | Documentado; demostración del equipo pendiente |
| 13. Mejora continua (6) | Apartado 15 y corrección móvil | Tres propuestas y una mejora aplicada |

Se distingue expresamente entre componentes comprobados, acciones de equipo pendientes y supuestos que requieren información del docente. No se atribuye una puntuación obtenida al trabajo: la evaluación corresponde al profesor.


## Capturas manuales adicionales

Se incorporaron ocho capturas de la revisión local de la interfaz en `evidencias/capturas_revision_usuario/`. El archivo `INDICE_CAPTURAS.md` identifica qué se observa en cada imagen. Son evidencias visuales de funcionamiento y no reemplazan la revisión con una persona externa que solicita la pauta.
