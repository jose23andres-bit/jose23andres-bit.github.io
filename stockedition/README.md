# StockEdition MVP

Plataforma demostrativa de reventa de activos profesionales procedentes de canales de liquidación y subasta.

## Propuesta

StockEdition transforma oportunidades difíciles de evaluar en una oferta clara para el comprador:

- selección limitada;
- coste completo calculado;
- precio público definido;
- separación entre inventario disponible y oportunidades bajo pedido;
- captación de demanda antes de comprometer capital;
- coordinación de documentación, inspección y logística.

El proveedor original se mantiene como información privada. StockEdition aparece ante el cliente como vendedor y debe asumir sus obligaciones contractuales, fiscales y de garantía.

## Qué funciona en este MVP

### Tienda pública

- Página de marca responsive.
- Catálogo con seis activos demostrativos.
- Filtros por categoría, disponibilidad y texto.
- Fichas completas de producto.
- Diferenciación entre `Disponible` y `Bajo pedido`.
- Formulario de solicitud y búsqueda personalizada.
- Persistencia local de solicitudes.

### Panel privado

- Resumen de valor publicado, margen medio y solicitudes.
- Pipeline de oportunidades.
- Tabla con costes y márgenes estimados.
- Alta de nuevas oportunidades.
- URL del proveedor guardada únicamente en el panel.
- Calculadora de puja máxima, coste total, beneficio, margen y recargo.
- Gestión básica del estado de las solicitudes.

## Ejecutar

No necesita descargar dependencias.

```bash
npm run check
npm run dev
```

Después se abre `http://localhost:4173`.

El panel privado está disponible desde el botón **Panel demo** o en `http://localhost:4173/#admin`.

## Datos y seguridad del prototipo

- Los activos, precios y referencias iniciales son ficticios.
- Los datos introducidos se guardan en `localStorage` del navegador.
- El panel no tiene autenticación.
- No hay pagos, correo, base de datos ni conexión con Escrapalia.
- No se copian fotografías, textos ni datos de terceros.

No debe publicarse como servicio real sin sustituir estas partes.

## Flujo comercial recomendado

1. Introducir una oportunidad y todos sus costes en el panel.
2. Calcular la puja máxima con un margen objetivo.
3. Publicarla como `Bajo pedido` para medir demanda sin cobrar una compra definitiva.
4. Recabar solicitudes y confirmar requisitos del comprador.
5. Inspeccionar documentación y estado del activo.
6. Adquirirlo en nombre del negocio.
7. Cambiarlo a `Disponible` cuando la propiedad y el precio estén asegurados.
8. Vender, facturar y coordinar la entrega como operación propia.

## Antes de pasar a producción

- Comprobar marca y dominio de StockEdition.
- Constituir la actividad y definir el tratamiento fiscal con una gestoría.
- Preparar contratos, información precontractual, privacidad y garantías.
- Obtener permiso para cualquier feed, fotografía o contenido de proveedores.
- Incorporar autenticación y permisos en el panel.
- Sustituir `localStorage` por una base de datos.
- Integrar correo, CRM y almacenamiento documental.
- Conectar pagos solamente para inventario adquirido y disponible.
- Añadir trazabilidad de cambios, copias de seguridad y analítica.
- Probar primero con una categoría y operaciones B2B controladas.
