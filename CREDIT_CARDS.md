# Implementación de tarjetas de crédito

Sección: /#/cards. Acceso desde el menú lateral, el encabezado de todas las pantallas y el resumen.

El frontend comparte el selector de medio de pago entre alta y edición. Las compras con TC envían tipo=gasto, medio_pago=tarjeta_credito, id_tarjeta y ningún id_fondo. Los pagos envían tipo=pago_tarjeta, un bolsillo de origen y ninguna categoría de gasto. No se piden credenciales bancarias.

Se conservan formularios de pagos compartidos desde bolsillos. En esta primera versión, las compras con TC corresponden al titular por el valor completo y no admiten división con terceros. No se crean calendarios automáticos de cuotas.

Backend y migración: ver ../README.md y ../supabase_migration_003_credit_cards.sql. Aplicar la migración antes de activar el backend nuevo. No se pudo aplicar en esta sesión porque no había conexión a Supabase; tampoco se pudo ejecutar la prueba PostgreSQL por falta de una instancia accesible. La verificación usa cálculos puros, API simulada y la interfaz con datos ficticios.

## Verificación realizada

- 32 pruebas de backend: cálculos de caja y deuda, meses anteriores, pagos parciales, intereses, dos tarjetas, fechas, validaciones, API, edición y autorización.
- 8 pruebas existentes del frontend siguen pasando. Compilación de producción correcta y lint sin errores; permanecen seis advertencias existentes sobre inicialización de estado en efectos.
- Las seis pantallas se revisaron en 320, 375, 768 y 1280 px, sin elementos del contenido principal fuera del ancho de la pantalla en las 24 combinaciones.
- Se ejercitaron alta de tarjeta, compra a crédito, abono, edición de abono, filtros del historial y acceso a la primera tarjeta desde un formulario vacío. Se inspeccionaron los cuerpos enviados: compra con id_fondo nulo; abono con tipo pago_tarjeta, categoría nula y montos de gasto en cero.
- Formularios y capturas inspeccionados en celular y escritorio con datos ficticios. Sin operaciones sobre datos financieros reales ni llamadas reales al proveedor de IA.
- Falta ejecutar y comprobar la migración y las pruebas SQL en la base real, y reiniciar/desplegar el backend y el frontend actualizados.
