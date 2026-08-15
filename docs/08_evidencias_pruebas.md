# Evidencias de pruebas

## Objetivo

Validar que el sistema Centro Motor cumple los flujos principales del enunciado.

## Ambiente de prueba

- URL local: `http://localhost:4000/app-test`
- Backend: Node.js + Express
- Base de datos: Neon PostgreSQL
- Usuario: `admin`

## Pruebas funcionales

| ID | Prueba | Pasos | Resultado esperado | Estado |
|---|---|---|---|---|
| P-01 | Login | Ingresar admin / Admin12345 | Acceso concedido | Aprobada |
| P-02 | Dashboard | Iniciar sesion y abrir panel | Indicadores visibles | Aprobada |
| P-03 | Crear cliente | Completar formulario de cliente | Cliente creado | Aprobada |
| P-04 | Crear vehiculo | Asociar vehiculo a cliente | Vehiculo creado | Aprobada |
| P-05 | Crear recepcion | Registrar ingreso de vehiculo | Recepcion creada | Aprobada |
| P-06 | Crear diagnostico | Completar diagnostico tecnico | Diagnostico creado | Aprobada |
| P-07 | Crear cotizacion | Generar cotizacion desde diagnostico | Cotizacion creada | Aprobada |
| P-08 | Aprobar cotizacion | Aprobar cotizacion seleccionada | Orden generada | Aprobada |
| P-09 | Facturar orden | Seleccionar orden y facturar | Factura creada | Aprobada |
| P-10 | Venta de producto | Registrar venta | Stock disminuye y factura se genera | Aprobada en flujo base |
| P-11 | Compra | Registrar compra de producto | Stock aumenta | Aprobada |
| P-12 | Registrar pago | Seleccionar factura pendiente | Saldo actualizado | Aprobada en flujo base |
| P-13 | Reportes | Abrir graficos | 5 reportes visibles | Aprobada |
| P-14 | Auditoria | Abrir auditoria | Eventos recientes visibles | Aprobada por endpoint |

## Bitacora de validacion local

Fecha de validacion: 09/08/2026.

Registros creados durante la prueba guiada:

- Cliente: ID 54.
- Vehiculo: ID 78.
- Recepcion: REC-000084.
- Diagnostico: ID 16.
- Cotizacion: COT-000032.
- Orden generada: OT-000182.
- Factura de orden: FAC-000204.
- Compra: ID 21.
- Venta: VEN-000206.
- Factura de venta: FAC-000206.
- Garantia: ID 11.
- Pago: registrado correctamente.

Validaciones tecnicas:

- `GET /health` respondio `ok`.
- Login de `admin` respondio con token JWT y rol de administrador.
- Todas las consultas principales respondieron sin error.
- `/app-test` cargo el dashboard con metricas reales.
- La seccion `Graficos` mostro los cinco reportes esperados sin errores de consola.

## Evidencias sugeridas para capturas

Capturar pantallas de:

1. Login exitoso.
2. Panel principal.
3. Crear cliente.
4. Crear vehiculo.
5. Crear recepcion.
6. Crear diagnostico.
7. Crear cotizacion.
8. Cotizacion aprobada y orden creada.
9. Factura creada.
10. Compra aumentando inventario.
11. Reportes graficos.
12. Auditoria visible.

## Resultado general

El sistema cuenta con los modulos requeridos para demostrar los flujos principales de un taller mecanico y la administracion de una base de datos relacional.
