# StockEdition MVP

Prototipo B2B de compra asistida para activos profesionales localizados en canales externos.

## Modelo económico

StockEdition no cobra por visitas ni afirma ser propietario de activos sujetos a adjudicación. El modelo implementado es:

- comisión de gestión: **10 % del precio base indicado en el encargo**;
- IVA del servicio: mostrado por separado;
- devengo: únicamente si la adquisición se formaliza conforme a un encargo aceptado;
- costes del canal, transporte, impuestos del activo, inspección y otros terceros: separados del 10 %;
- solicitudes: identificadas con una referencia `ENC-año-número`.

Ejemplo con una base de 10.000 €:

- base: 10.000 €;
- gestión StockEdition: 1.000 €;
- IVA del 21 % sobre la gestión: 210 €;
- subtotal: 11.210 €, antes de costes externos.

El 10 % es ingreso bruto, no beneficio neto.

## Qué funciona

### Sitio público

- Diseño original y responsive.
- Catálogo demostrativo con cálculo automático del 10 % y su IVA.
- Desglose visible en tarjetas y fichas.
- Separación entre oportunidad validada y activo sujeto a adjudicación.
- Solicitud B2B con empresa, NIF/CIF, presupuesto y aceptación expresa de la comisión.
- Referencia trazable de solicitud.
- Aviso legal, condiciones y privacidad en versión borrador.
- Sección que identifica a Escrapalia como canal externo sin afirmar afiliación.

### Panel privado

- Base económica monitorizada y comisión potencial.
- Pipeline de oportunidades.
- URL original privada.
- Alta manual de oportunidades.
- Calculadora de adjudicación, comisión del canal, costes externos, gestión del 10 %, IVA y presupuesto máximo.
- Gestión local de solicitudes de encargo.

## Ejecutar

No requiere descargar dependencias:

```bash
npm run check
npm run dev
```

Tienda: `http://localhost:4173`

Panel: `http://localhost:4173/#admin`

## Límites legales y operativos

El prototipo **no está listo para aceptar contratos, pagos ni datos reales**. Antes de activarlo hay que:

1. Incorporar nombre o razón social, NIF/CIF, domicilio, contacto y datos registrales del prestador.
2. Validar con abogado y gestoría el contrato de encargo, IVA y facturación.
3. Definir con precisión qué hecho acredita el éxito y cuándo se devenga la comisión.
4. Preparar un documento individual por operación con base de cálculo, presupuesto máximo, duración y terminación.
5. Sustituir `localStorage` por una base de datos con autenticación, permisos y copias de seguridad.
6. Implantar firma, correo transaccional, facturación y trazabilidad.
7. Verificar las condiciones del canal externo antes de actuar o pujar por terceros.
8. Obtener permiso para cualquier fotografía, texto, feed o API de terceros.
9. No presentar como propio ni disponible un activo que todavía no se haya adquirido.
10. Comprobar la disponibilidad jurídica de la marca StockEdition.

## Relación con Escrapalia

StockEdition no está afiliado, patrocinado ni respaldado por Escrapalia. El prototipo solo contiene un enlace identificativo a su página pública. No copia ni incrusta su catálogo. Las oportunidades reales deberán introducirse manualmente con contenido propio o mediante una integración autorizada.

## Datos del prototipo

- Los activos y precios iniciales son ficticios.
- Los formularios se guardan en el navegador mediante `localStorage`.
- El panel no tiene autenticación.
- No existen pagos, backend, firma ni envío de correo.
