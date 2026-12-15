# Auditoría UX/UI — Finanzas & despensa

Fecha: 14 de diciembre de 2026.

Alcance: frontend React, sus cinco pantallas, navegación, autenticación, formularios y comunicación con la API. Se conservaron los cambios existentes en despensa, su paginación y su cliente API. No se modificaron registros reales ni se desplegó a producción.

## Hallazgos y correcciones

| Prioridad | Hallazgo | Corrección implementada |
| --- | --- | --- |
| P1 | Inputs, hijos flex y cifras imponían anchos mínimos en pantallas estrechas. | Contenedores flexibles, min-width: 0, rejillas adaptables y separación de cifras y moneda. Sin ocultar globalmente el overflow. |
| P1 | Historial concentraba descripción, importe y acciones en una fila. | Distribución en dos filas en celular; las descripciones largas pueden partirse. |
| P1 | El botón de bolsillos no mostraba su modal. | Modal montado en App y acceso disponible desde el encabezado móvil. |
| P1 | Se anunciaba éxito en despensa antes de confirmar la operación. | Esperar el resultado, mostrar errores y actualizar también el resumen. |
| P1 | Respuestas HTTP y respuestas ok:false se trataban como datos normales. | Manejo central de errores, sesión vencida y estados de carga y recuperación. |
| P1 | Una búsqueda antigua podía sustituir resultados recientes. | Identificación de solicitudes en despensa e historial; protección del análisis y calendario frente a respuestas antiguas. |
| P1 | Formularios permitían montos inválidos y divisiones incoherentes. | Validación compartida de concepto, importe, fecha, precios y suma de aportes. |
| P1 | Editar podía alterar la clasificación del fondo conjunto y perder información del préstamo. | Conservar el fondo y los datos del desglose; no clasificar automáticamente todo el fondo conjunto como aporte de terceros. |
| P1 | Guardar o editar dejaba el historial desactualizado o sin filtros. | Actualización del listado usando los filtros vigentes. |
| P1 | Eventos únicos no enviaban fecha_puntual. | Fecha del mes visible y validación de que el día exista. |
| P2 | La gráfica del gasto propio consultaba una propiedad distinta de la API. | Uso de total_gastos_neto_propio con compatibilidad para la clave anterior. |
| P2 | Controles pequeños, foco poco visible, zoom bloqueado y modales sin gestión de teclado. | Áreas táctiles ampliadas, foco visible, zoom habilitado, PIN editable con teclado, Escape y devolución de foco en diálogos. |
| P2 | Duplicación de temas y colores poco legibles en claro. | Tema claro único, eliminación del estado y selectores de tema y variantes oscuras; contraste y colores consistentes. |
| P2 | El calendario quedaba debajo de varios resúmenes. | Cuadrícula antes de los resúmenes y controles de fecha más directos. |
| P2 | La gráfica vacía parecía contener un gasto seleccionable. | Estado vacío explícito sin categorías ficticias seleccionables. |
| P2 | La PWA podía mostrar primero HTML antiguo. | HTML con estrategia de red primero y respaldo de caché; caché v2. |
| P2 | Toda la analítica se descargaba al abrir el resumen. | Carga diferida por sección: entrada principal de ~600 KB a ~326 KB sin comprimir. |
| P2 | El dictado no detenía realmente el reconocimiento y la vista previa retenía recursos. | Detener/cancelar reconocimiento y liberar URLs de imágenes; conservar el texto cuando falla una solicitud. |

## Verificación

- Compilación de producción ejecutada correctamente.
- Ocho pruebas automatizadas con Node y Vite: importes y fechas, división de pagos, fallos de API, JSON inválido, sesión vencida, fallo al actualizar despensa, carreras de búsqueda y filtros del historial.
- Navegación de las cinco pantallas en navegador Chromium integrado a 320, 375, 768 y 1280 píxeles: cero elementos del contenido principal fuera del ancho de la ventana en las veinte combinaciones comprobadas.
- Comprobación adicional del desglose y comparación de categorías, fechas personalizadas, formulario de movimiento, bolsillos y detalle de días; Escape y foco en diálogos.
- Capturas inspeccionadas en escritorio y celular. Sesión final de navegación sin errores de consola.
- Lint sin errores; permanecen advertencias sobre inicialización de estados desde efectos en componentes existentes. No equivalen a una certificación de accesibilidad completa.

## Límites

La revisión usa datos ficticios definidos en tests/preview.html; esa página no se incluye en dist. No se ejercitaron compras ni cambios sobre datos reales, lectura de facturas con el proveedor, micrófono físico, teclado de iOS, instalación de PWA u operación sin conexión en un equipo físico. La validación responsive corresponde a tamaños emulados, no a pruebas físicas en Android o iOS.

## Reproducir

Desde frontend: npm test, npm run build y npm run lint.

Con npm run dev se puede abrir /tests/preview.html para revisar la interfaz con datos ficticios. El PIN y todas las solicitudes de esa página están simulados, sin cambios en el backend.
