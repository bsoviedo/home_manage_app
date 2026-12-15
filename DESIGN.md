# Finanzas & despensa — interfaz

Aplicación de operación cotidiana: registrar movimientos, consultar saldos, organizar pagos y consumir primero los alimentos más antiguos.

## Apariencia

Un solo tema claro, adecuado para consultar desde el celular con luz ambiente. Fondo verde grisáceo #f3f6f5, superficies blancas, texto #1c302c, secundario #596c65, borde #dfe7e2 y acción principal #166b58. Ingresos verdes, gastos rojizos y aportes de terceros violetas; cada estado también debe identificarse por texto.

Tipografía de sistema para lectura y carga rápida. Títulos de página de 24–32 px, contenido operativo entre 13 y 16 px y metadatos desde 11 px. Cifras financieras con numerales tabulares y moneda separada cuando el espacio es reducido. Iconos Lucide consistentes.

## Estructura

Navegación lateral desde 768 px, plegable; navegación inferior de cinco destinos en celular, con espacio de seguridad y reserva inferior en el contenido. Cada pantalla tiene título y descripción propios. Bolsillos disponibles también desde el encabezado móvil.

En celular: registro rápido con campo en una fila y acciones debajo; indicadores en dos columnas; movimientos con importe y acciones en segunda fila; calendario antes de resúmenes. Los hijos flex y grid deben permitir encogerse. No usar overflow-x:hidden global como sustituto de corregir el ancho.

## Interacción

Controles táctiles de al menos 44 px en celular. Foco visible, zoom habilitado y etiquetas accesibles en formularios. Diálogos con rol, nombre, foco inicial, recorrido de Tab contenido, Escape y restitución de foco. Estados de carga, vacío y error visibles. Anunciar éxito después de guardar, conservar filtros y actualizar vistas dependientes.

## Implementación

Tokens y reglas compartidas en src/index.css. Componentes de navegación en src/components/layout. Validación en src/utils/transactions.js y gestión de diálogos en src/hooks/useDialog.js. Evitar reintroducir selectores de tema o variantes dark.


## Despensa

Modo de operación: localizar un producto, usarlo o cambiar su categoría manualmente.
Inventario en filas dentro de una sola superficie: nombre y fecha, categoría, importe y acciones alineadas en escritorio; distribución vertical en celular sin desbordamiento.
Búsqueda y orden en la primera fila; categorías como filtros visibles y estado En casa/Dañados separado.
La categoría es una etiqueta con lápiz. Al pulsarla se abre un editor dentro de la fila, con opciones explícitas, Guardar y Cancelar. Escape cancela y devuelve el foco al control. No se guarda al seleccionar una opción.
Alimentos sigue siendo el valor predeterminado. Para las otras categorías la acción se llama Se usó o se acabó y no se ofrece marcar como dañado; persiste el mismo estado consumido del inventario.


La selección múltiple usa casillas por fila y Seleccionar esta página, con contador y Quitar selección.
Las acciones de grupo aparecen solo con productos seleccionados: cambiar categoría (con Aplicar y Cancelar), marcar alimentos como consumidos o los demás como usados/acabados.
Cambiar búsqueda, categoría, estado, orden o página limpia la selección. La barra de acciones permanece accesible al desplazarse y se adapta a celular.
