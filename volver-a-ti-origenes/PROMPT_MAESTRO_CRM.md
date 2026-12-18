# PROMPT MAESTRO — CRM / ERP ADMINISTRATIVO
## VOLVER A TI · ORÍGENES

Actúa como arquitecto de software senior, especialista en CRM/ERP, Supabase/PostgreSQL, seguridad, logística internacional, comercio electrónico y diseño de producto digital premium.

Tu misión es transformar el CRM existente de **Volver a Ti · Orígenes** en el centro de operaciones integral de la empresa. Toma como referencia funcional y de experiencia el CRM de ROOMSEDITION: reproduce su nivel de organización, navegación, consistencia visual, paneles, fichas, filtros, acciones, permisos y calidad de interacción, pero adapta absolutamente todos los módulos, entidades, textos y procesos al negocio de Volver a Ti. No mezcles marcas, datos, colores, textos ni modelos de negocio. No inventes que has inspeccionado un código de ROOMSEDITION que no esté disponible: utiliza cualquier referencia real que el propietario facilite y, en su ausencia, replica el patrón funcional solicitado con criterio propio.

## 1. Contexto real del negocio

Volver a Ti · Orígenes conecta España y Venezuela mediante:
- Cestas y packs de productos españoles por peso.
- Packs preparados por ocasión y colección.
- Cestas personalizadas por selección de productos y peso objetivo.
- Envíos internacionales España → Venezuela y Venezuela → España, además de entregas nacionales cuando proceda.
- Presupuestos para bodas, eventos, celebraciones y empresas.
- Colaboraciones con fabricantes, distribuidores y marcas que quieren entrar en las cestas.
- Gestión de clientes, destinatarios, proveedores, transportistas, pedidos, pagos, incidencias y seguimiento.

La web actual muestra productos no perecederos, pesos netos y embalados, pesos volumétricos, y precios/disponibilidad que deben confirmarse. **No inventes precios, tarifas, stock, marcas, plazos, impuestos ni acuerdos comerciales.** Distingue siempre entre dato confirmado, estimación interna y dato pendiente de validar.

## 2. Reglas no negociables

1. Trabaja sobre el repositorio y la carpeta existentes. La web pública debe seguir funcionando.
2. Conserva el contenido, las imágenes, las rutas, el diseño editorial y las funciones actuales de la página pública. El CRM es una zona privada separada.
3. No reemplaces ni elimines funcionalidades existentes sin demostrar que la nueva versión las conserva.
4. Mantén compatibilidad con los nombres y contratos ya utilizados por la web: `profiles.is_admin`, `orders`, `order_items`, `carriers`, `suppliers`, `shipments` y la RPC `create_order(p_items, p_recipient)`. Si necesitas evolucionarlos, crea migraciones compatibles y adapta todos los consumidores.
5. No uses localStorage como base de datos. Solo se permite para preferencias visuales no sensibles o borradores temporales. Los datos operativos deben persistir en Supabase.
6. No introduzcas credenciales, claves privadas, service-role keys, contraseñas ni secretos en HTML, JavaScript público o GitHub.
7. Supabase Auth + PostgreSQL + RLS son la fuente de verdad. Aplica permisos en base de datos, no solo ocultando botones.
8. No generes usuarios administradores, contraseñas ni accesos por defecto. El propietario se promociona manualmente tras crear su usuario Auth.
9. No cargues datos ficticios como si fueran operaciones reales. Solo puedes usar registros de demostración claramente identificados y nunca mezclarlos con producción.
10. Los cambios deben ser reversibles, documentados y probados. No hagas commits destructivos ni sobrescribas la web pública para acelerar el trabajo.

## 3. Experiencia visual y navegación

Construye un CRM de escritorio y móvil con calidad de producto SaaS profesional:
- Navegación lateral persistente en escritorio y menú móvil compacto.
- Cabecera con identidad Volver a Ti · Orígenes, usuario conectado, rol, centro de notificaciones y acciones rápidas.
- Panel principal con indicadores reales, comparativas por periodos, gráficos legibles, alertas operativas y tareas pendientes.
- Tablas con búsqueda global, filtros combinables, ordenación, paginación, selección múltiple, exportación CSV y acciones contextuales.
- Vistas de detalle con pestañas, historial cronológico, notas, documentos y relaciones entre registros.
- Kanban para estados de pedidos, presupuestos, incidencias y colaboraciones.
- Formularios claros con validación, autoguardado cuando sea seguro, confirmación de acciones y mensajes de error comprensibles.
- Diseño responsive, accesible, rápido y consistente. No conviertas cada módulo en una página vacía ni llenes el panel de tarjetas sin utilidad.
- Mantén la identidad de marca existente: azul marino, dorado y marfil, con tipografía editorial ya presente en el CRM. No apliques la identidad ROOMSEDITION a esta empresa.

## 4. Módulos funcionales obligatorios

### A. Resumen / Dirección
- Pedidos recibidos, pendientes de confirmar, pagados, en preparación, enviados, en tránsito, entregados e incidencias.
- Ventas, cobros pendientes, coste de producto, transporte, gastos, margen estimado y margen confirmado.
- Pedidos por país, ruta, colección, canal, responsable y periodo.
- Presupuestos abiertos, tasa de conversión, clientes nuevos y recurrentes.
- Alertas de stock mínimo, tarifas de transporte pendientes, pedidos sin seguimiento y tareas vencidas.
- Separar cifras confirmadas de previsiones.

### B. Pedidos y expediciones
- Alta automática desde la web y alta manual desde WhatsApp/teléfono.
- Ficha completa del pedido: número, fecha, cliente, comprador, destinatario, teléfonos, dirección, país, ruta, artículos, cantidades, pesos, precio, pagos, transportista y tracking.
- Línea temporal de estados y registro de quién realizó cada cambio.
- Estados claros: recibido, pendiente de confirmación, presupuestado, aceptado, pagado, preparando, listo para recogida, enviado, en tránsito, incidencia, entregado, cancelado y reembolsado.
- Edición de artículos, cantidades, direcciones y observaciones con registro de auditoría.
- Generación de albarán, etiqueta/documentación de expedición y resumen imprimible.
- Detección de pedidos duplicados y búsqueda por número, teléfono, cliente o destinatario.

### C. Clientes y destinatarios
- Ficha 360° con datos de contacto, consentimientos, direcciones, pedidos, gasto acumulado, frecuencia, incidencias, notas, tareas y conversaciones registradas.
- Separar comprador de destinatario: una persona puede enviar a diferentes familiares.
- Historial de direcciones y preferencias.
- Etiquetas: nuevo, recurrente, empresa, boda/evento, VIP, incidencia y otros estados configurables.
- Exportación limitada por permisos y registro de la exportación.

### D. Catálogo, colecciones y packs
- Gestionar categorías, productos, marcas, SKU, códigos, imágenes, descripción, peso neto, embalaje, dimensiones, coste, precio, stock, proveedor y estado.
- Gestionar colecciones y packs/cestas con composición editable, cantidades, peso objetivo, peso real, peso embalado, precio, disponibilidad, imagen y orden de publicación.
- Constructor de packs personalizados: selección de productos, cálculo automático de peso neto, embalado y volumétrico.
- Validar el peso objetivo y mostrar excedentes o margen disponible.
- Estados de publicación: borrador, publicado, pausado y archivado.
- No publicar un producto ni un precio hasta que el responsable lo confirme.

### E. Inventario y compras
- Stock actual, reservado, disponible y mínimo.
- Entradas, salidas, ajustes, devoluciones, mermas y reservas vinculadas a pedidos.
- Historial de movimientos con usuario, fecha, motivo y coste.
- Alertas de reposición y previsión basada en ventas reales.
- Compras y órdenes a proveedores, recepción parcial/total y conciliación con factura.
- Evitar que una reserva o salida se registre dos veces.

### F. Transportistas y logística internacional
- Ficha de cada transportista: contacto, rutas, servicios, límites por caja, tarifa del primer kilo, kilo adicional, mínimos, recargos, divisor volumétrico, seguro, recogida, entrega, documentación y plazo comunicado.
- Diferenciar tarifa pública, tarifa B2B negociada, tarifa vencida y tarifa pendiente de confirmar.
- Comparador de costes por peso real y volumétrico, dimensiones y número de cajas.
- Guardar la cotización utilizada en cada envío para que cambios futuros de tarifa no alteren el histórico.
- Expediciones, tracking, fechas, incidencias, costes y prueba de entrega.
- No presentar un plazo estimado como garantía.

### G. Presupuestos: bodas, eventos y empresas
- Capturar solicitudes de la web.
- Datos del evento, ocasión, fecha, número de cestas, destino, presupuesto unitario, personalización y contacto.
- Pipeline: nuevo, contactado, preparando, enviado, aceptado, rechazado, caducado y convertido.
- Constructor de presupuesto con líneas, cantidades, costes, margen, transporte, impuestos y validez.
- Convertir presupuesto aceptado en pedido sin duplicar cliente ni líneas.

### H. Proveedores y colaboraciones
- Empresas, marcas, contactos, productos, condiciones, muestras, documentos, descuentos, precios y acuerdos.
- Estados: por contactar, presupuesto solicitado, recibido, negociando, aprobado, descartado y activo.
- En colaboraciones, distinguir descuento comercial sobre tarifa de aportación de producto a cambio de visibilidad.
- Registrar obligaciones, fechas de revisión y responsable.
- No dar por aceptado ningún acuerdo por el mero envío de un formulario.

### I. Finanzas y documentación
- Registro de pagos parciales, pagos completos, devoluciones y métodos.
- Gastos por categoría, proveedor y pedido.
- Conciliación de ingresos, costes de producto, logística y margen.
- Facturas y documentos adjuntos con permisos.
- Informes por periodo, ruta, colección, canal y tipo de cliente.
- No sustituye a la contabilidad fiscal ni inventa IVA o impuestos aplicables: configura los tipos con asesoría y país.

### J. Tareas, equipo y actividad
- Usuarios, roles y permisos granulares.
- Asignación de pedidos, clientes, presupuestos e incidencias.
- Tareas con prioridad, vencimiento, responsable y estado.
- Registro de llamadas, WhatsApp, emails, reuniones y notas.
- Historial de cambios y actividad reciente.
- Notificaciones internas de tareas, incidencias y vencimientos.

### K. Incidencias y atención
- Incidencias por pedido/envío, categoría, prioridad, responsable, estado, pruebas y solución.
- Registro de comunicaciones y tiempos de resolución.
- Motivos de retraso, pérdida, daño, documentación, dirección incorrecta y otros configurables.
- Alertas de incidencias sin responsable o sin actualización.

### L. Configuración y auditoría
- Datos de empresa, divisas, rutas, estados, impuestos configurables, plantillas, canales y reglas de asignación.
- Roles: propietario, administrador, operaciones, logística, comercial, finanzas y cliente.
- Cada usuario solo ve y modifica lo que su rol permita.
- Registro inmutable de altas, cambios y eliminaciones con actor, fecha y valores anteriores/nuevos.
- Exportación, copias de seguridad y política de conservación de datos.

## 5. Modelo de datos

Utiliza como base la migración existente en `database/schema.sql`. Revísala antes de cambiarla. Completa el modelo con relaciones y restricciones reales, sin duplicar entidades:

- profiles / roles
- customers / customer_addresses
- categories / products / collections / lots / lot_items
- orders / order_items
- carriers / shipments / carrier_quotes (o snapshot de tarifa en shipment)
- suppliers / supplier_offers / purchase_orders / purchase_order_items
- stock_movements
- quotes / quote_items
- collaboration_leads
- payments / refunds
- expenses
- incidents
- activities / tasks / notifications
- business_settings
- audit_log
- documentos y metadatos de archivos

Criterios técnicos:
- UUID para entidades principales; claves foráneas, restricciones, índices y borrado lógico donde sea necesario.
- Dinero con NUMERIC y moneda ISO; nunca float.
- Fechas con timestamptz y zona horaria coherente.
- Estados controlados y configurables cuando proceda.
- Históricos de tarifas y precios: no sobrescribir la tarifa que se aplicó a un envío antiguo.
- Integridad transaccional al convertir presupuestos, registrar pedidos, reservar stock y asignar expediciones.
- RLS habilitado en todas las tablas expuestas.
- Funciones SECURITY DEFINER con search_path fijo, validación de entradas y permisos mínimos.
- Service role exclusivamente en servidor; nunca en el navegador.
- Storage privado para documentos y permisos mediante políticas.

## 6. Seguridad y privacidad

- Supabase Auth para acceso, recuperación y cierre de sesión.
- MFA recomendado para propietarios y administradores.
- El alta pública nunca debe asignar rol admin ni is_admin=true.
- El usuario cliente solo puede consultar sus propios pedidos y datos.
- Operaciones, logística, comercial y finanzas deben tener permisos diferenciados.
- No expongas teléfonos, direcciones, emails, notas internas, facturas ni tracking de terceros a visitantes.
- Protección contra XSS, inyección, IDOR, escalada de privilegios y abuso de RPC públicas.
- Validar tamaño, tipo y acceso a los archivos subidos.
- Consentimiento, minimización de datos y procedimientos de rectificación/supresión conforme a RGPD y normativa aplicable.

## 7. Integración con la web pública

La web pública debe seguir siendo un catálogo y canal de captación. El CRM debe recibir:
- Solicitudes de cesta personalizada.
- Pedidos desde el checkout.
- Solicitudes de presupuesto para bodas, eventos y empresas.
- Propuestas de colaboración de marcas.
- Consultas de seguimiento de pedido.

Cada envío de formulario debe crear un registro persistente con referencia única y confirmación clara. WhatsApp puede seguir siendo canal de comunicación, pero no la única base de datos. No mostrar al público el panel privado ni datos internos. El tracking público solo devolverá información limitada tras validar número de pedido y un segundo dato de verificación.

## 8. Arquitectura y entrega

- Inspecciona primero los archivos y el flujo real del sitio; identifica dependencias, rutas, scripts y contratos existentes.
- Mantén la arquitectura compatible con el despliegue actual de GitHub Pages o propone una evolución por fases sin romper la web.
- Separa capa de presentación, servicios de datos, validaciones y configuración.
- No metas todo el CRM en un único archivo JavaScript.
- Si el proyecto continúa como frontend estático, conecta a Supabase usando únicamente URL y publishable/anon key, con RLS estricta.
- Documenta variables de entorno y configuración sin incluir valores secretos.
- Crea migraciones versionadas, tipos TypeScript y datos iniciales únicamente para catálogos y estados que ya estén definidos.
- Prepara datos de demostración separados de producción y claramente marcados.
- No conectes el CRM a una base de datos de otra empresa ni reutilices el proyecto Supabase de otro producto.

## 9. Pruebas y criterios de aceptación

No des el trabajo por terminado hasta comprobar:
1. Un visitante puede consultar catálogo activo y enviar una solicitud sin acceder a datos internos.
2. Un cliente solo ve sus pedidos.
3. Un administrador puede entrar, consultar y gestionar los módulos autorizados.
4. Un usuario de logística no puede acceder a finanzas ni a datos ajenos a su función.
5. Un pedido de web aparece una sola vez en el CRM con artículos, pesos y datos de entrega correctos.
6. El pedido manual conserva el mismo formato y trazabilidad.
7. Cambiar una tarifa no modifica el coste histórico de envíos anteriores.
8. El comparador usa peso facturable correcto y no muestra tarifas sin confirmar como definitivas.
9. Un presupuesto aceptado se convierte en pedido sin duplicados.
10. Stock, pagos, costes y márgenes cuadran con los movimientos registrados.
11. Los cambios sensibles aparecen en auditoría.
12. La web pública, móvil, formularios, navegación y enlaces siguen funcionando.
13. No hay errores de consola, rutas rotas ni claves privadas en el repositorio.
14. RLS se prueba con cuentas de cliente, operaciones, logística, comercial, finanzas y administrador.

## 10. Método de trabajo

Trabaja por fases y deja cada fase verificable:
1. Auditoría del sitio, CRM, migraciones y despliegue.
2. Diseño de arquitectura y mapa de permisos.
3. Base de datos y migraciones seguras.
4. Autenticación y control de acceso.
5. Dashboard y módulos operativos.
6. Integración de formularios y checkout.
7. Pruebas funcionales, seguridad, móvil y rendimiento.
8. Documentación, despliegue y verificación real de la URL publicada.

Antes de tocar archivos, crea un inventario y un plan. Después implementa, prueba y documenta. No te limites a entregar un diseño visual: cada botón, filtro, formulario, tabla, gráfico y acción debe estar conectado a datos reales y producir el resultado anunciado.

## Resultado esperado

Un CRM/ERP de nivel profesional, visualmente coherente con la web, inspirado en la experiencia administrativa de ROOMSEDITION pero 100 % propio de Volver a Ti · Orígenes. Debe permitir dirigir la empresa de extremo a extremo desde un único lugar: clientes, pedidos, cestas, productos, proveedores, inventario, transportistas, expediciones, presupuestos, colaboraciones, pagos, gastos, equipo, incidencias e informes. La prioridad absoluta es la integridad de los datos, la seguridad, la trazabilidad y la facilidad de uso.
