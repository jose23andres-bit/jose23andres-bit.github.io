# NEXO — Informe técnico y hoja de ruta

Fecha de revisión: 9 de diciembre de 2026  
Repositorio: `jose23andres-bit/jose23andres-bit.github.io`  
Landing: https://jose23andres-bit.github.io/nexo/

## 1. Qué es NEXO

NEXO es una plataforma de intermediación de espacios en España con dos verticales:

- **NEXO Rooms / Habinza:** conecta personas que buscan habitaciones de larga estancia con propietarios.
- **NEXO Events / Ven u zo:** conecta grupos, marcas y organizadores con venues para fiestas, celebraciones y eventos.

La propuesta de cara a quien busca es solicitar y recibir opciones sin pagar una tarifa de intermediación a NEXO. El modelo comercial previsto remunera a NEXO por el lado del propietario o venue, conforme a condiciones pactadas y comunicadas contractualmente.

**La comisión, márgenes, reglas de cálculo, datos financieros y notas internas son información comercial confidencial. Nunca deben aparecer en páginas públicas, metadatos, JSON descargables públicos, código de cliente ni respuestas visibles al cliente.** No introducir cifras ni porcentajes de comisión en el sitio público.

## 2. Estado técnico verificado

La web está desplegada como sitio estático en GitHub Pages. El frontend está construido con HTML, CSS y JavaScript vanilla. Los módulos de Rooms y Events utilizan `localStorage` como almacenamiento de navegador; el CRM tiene flujos de administración mediante PIN/sesión local.

Esto sirve como prototipo funcional local, pero no como infraestructura multiusuario de producción. Los datos no se sincronizan entre dispositivos o usuarios y pueden perderse al limpiar el navegador. Un PIN comprobado en código JavaScript o una sesión guardada en `localStorage` no protege datos de forma robusta frente a alguien que inspeccione el navegador o los archivos publicados.

**No anunciar todavía** cuentas multi-dispositivo, inventario nacional sincronizado, verificación documental, matching operativo centralizado, pagos, firma digital ni protección jurídica automática de presentaciones si no hay backend y procedimientos que lo soporten.

## 3. Riesgos críticos antes de escalar

1. **Confidencialidad y control de acceso.** No guardar comisiones, credenciales, contactos sensibles o notas privadas en código público ni confiar en PIN local como mecanismo de seguridad.
2. **Persistencia y concurrencia.** `localStorage` está ligado al navegador y origen. Dos agentes o dispositivos no comparten una base de datos; pueden sobrescribir o perder cambios.
3. **Cumplimiento y confianza.** Definir el papel de NEXO, términos de intermediación, condiciones de honorarios para proveedores, privacidad, cookies, retención de datos y canales de ejercicio de derechos antes de captar a escala.
4. **Calidad del inventario.** No publicar espacios como disponibles, verificados o reservables sin comprobación humana y fecha de última confirmación.
5. **Operaciones y trazabilidad.** Necesidad de registro de consentimientos, fuente del lead, historial de contactos, presentaciones, estado, responsable y evidencias de acuerdos.

## 4. Arquitectura objetivo recomendada

Mantener GitHub Pages como hosting del frontend inicialmente y migrar datos/identidad a un backend gestionado, por ejemplo Supabase:

- Auth: identidades separadas para administración, propietario, candidato y operador.
- Postgres: tablas `profiles`, `owners`, `rooms`, `seekers`, `venues`, `event_requests`, `matches`, `presentations`, `deals`, `payments`, `tasks` y `audit_log`.
- Row Level Security (RLS): políticas probadas por rol; acceso de un propietario solo a sus propios espacios y solicitudes que legítimamente le correspondan.
- Funciones de servidor / Edge Functions: cálculos de comisión, asignaciones, cambios de estado y cualquier operación que use secretos o reglas privadas.
- Storage privado: documentos de identidad, contratos y material no público con políticas de acceso y enlaces firmados de duración limitada.
- Backups, logs, monitorización y exportación controlada.

**Regla innegociable:** las comisiones y cualquier dato financiero interno se calculan y consultan solo en servidor para usuarios autorizados. No basta con ocultar un campo mediante CSS o JavaScript.

## 5. Hoja de ruta por fases

### Fase 0 — Higiene del MVP
- Mantener la landing pública separada de rutas administrativas.
- Eliminar datos de demostración antes de cualquier uso real.
- Revisar formularios, consentimiento, privacidad, términos y mensajes transaccionales.
- Etiquetar internamente datos no verificados y no exponerlos como inventario confirmado.
- Añadir pruebas de navegación móvil, teclado, contraste, errores de formulario y enlaces.

### Fase 1 — Backend seguro
- Crear proyecto Supabase y entornos de desarrollo/producción.
- Diseñar esquema, migraciones y RLS antes de importar datos reales.
- Implementar Auth y roles; prohibir credenciales compartidas.
- Migrar datos desde exportaciones JSON locales, con validación, deduplicación y respaldo previo.
- Mover cálculos privados a funciones de servidor y crear pruebas de autorización negativas.

### Fase 2 — Operación y captación
- CRM centralizado con pipeline por Rooms y Events.
- Registro de origen de lead, responsable, fecha de último contacto, próxima acción y motivo de pérdida.
- Confirmación periódica de disponibilidad y precios.
- Matching explicable que sugiera opciones, pero que requiera validación humana.
- Plantillas de email/WhatsApp y seguimiento con consentimiento y registro.

### Fase 3 — Escala
- Panel de métricas por vertical y ciudad.
- Automatizaciones con límites y supervisión humana.
- Analítica de conversión: lead → cualificado → presentado → visita → acuerdo → cobro.
- Pruebas de carga, backups restaurables, seguridad y continuidad.

## 6. Métricas que importan

Medir por vertical y ciudad, no mezclar habitaciones y eventos:

- Leads recibidos y porcentaje contactado.
- Tiempo hasta primer contacto.
- Porcentaje cualificado.
- Inventario activo con disponibilidad confirmada y fecha de verificación.
- Matches enviados y tasa de aceptación.
- Visitas o reuniones realizadas.
- Conversión de presentación a acuerdo.
- Tiempo hasta cierre.
- Cancelaciones, reclamaciones y motivos de pérdida.
- Ingresos netos internos por operación (solo para perfiles autorizados).

No inventar métricas ni publicar cifras de tracción sin datos reales y periodo definido.

## 7. Posicionamiento y copy

### Rooms
“Encuentra tu próxima habitación” y “Propietarios: encuentra al candidato adecuado”. Reforzar claridad de zona, precio, gastos, fianza, disponibilidad, duración, convivencia y pasos del proceso.

### Events
“Tu evento merece el lugar ideal”. Mostrar tipo de espacio, capacidad, ciudad, fecha, condiciones incluidas, rango de presupuesto y facilidad para solicitar opciones.

### Confianza
Evitar expresiones como “verificado”, “garantizado”, “reservado” o “proceso seguro” salvo que exista una comprobación real, definida y demostrable. Explicar que enviar una solicitud no equivale a reserva ni garantiza disponibilidad.

## 8. Estrategia inicial de mercado

No intentar cubrir toda España con inventario vacío. Empezar por una ciudad y un segmento concreto en cada vertical, validar demanda y oferta, y expandirse cuando existan datos.

- Rooms: captar propietarios con habitaciones disponibles, documentar condiciones, confirmar precio y disponibilidad, y cualificar candidatos con criterios objetivos y no discriminatorios.
- Events: priorizar venues con capacidad y calendario adecuados; recoger ficha técnica, aforo autorizado, horarios, restricciones, mínimos, servicios y condiciones de contratación.
- Trabajar manualmente las primeras operaciones para aprender antes de automatizar.
- No prometer resultados, audiencia, reservas ni volumen de clientes a proveedores sin evidencia.

## 9. Veredicto de producto

La portada funciona como selector de dos verticales y el código constituye una base de MVP/prototipo. **No debe tratarse todavía como plataforma transaccional segura ni CRM multiusuario de producción.** La prioridad no es añadir más animaciones o funciones, sino backend, permisos, privacidad, inventario fiable y trazabilidad.

## 10. Checklist de publicación

- [ ] No hay comisiones, porcentajes ni márgenes en contenido público.
- [ ] No hay credenciales, PIN, tokens ni claves privadas en el repositorio.
- [ ] Formularios explican finalidad, responsable, privacidad y expectativas de respuesta.
- [ ] No se presenta inventario no confirmado como disponible.
- [ ] Las condiciones económicas del proveedor están documentadas antes de la operación.
- [ ] Los permisos de cada rol se prueban también intentando acceder a datos ajenos.
- [ ] Se dispone de exportación y restauración probada de datos.
- [ ] Todas las rutas y enlaces se revisan en móvil y escritorio.
