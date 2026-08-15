# Presentacion - Centro Motor

## Diapositiva 1: Portada

Centro Motor  
Sistema web de administracion de taller mecanico  
Proyecto final de Administracion de Base de Datos

## Diapositiva 2: Problema

- Informacion dispersa.
- Dificultad para dar seguimiento al vehiculo.
- Falta de trazabilidad.
- Control manual de inventario y facturas.

## Diapositiva 3: Objetivo

Desarrollar un sistema web conectado a PostgreSQL que permita administrar clientes, vehiculos, recepciones, diagnosticos, cotizaciones, ordenes, inventario, facturacion, pagos, garantias, auditoria y reportes.

## Diapositiva 4: Arquitectura

- Frontend demostrable: `/app-test`.
- Backend: Node.js + Express.
- Base de datos: PostgreSQL en Neon.
- Seguridad: JWT, roles y permisos.
- Hosting sugerido: Render + Neon.

## Diapositiva 5: Modelo de datos

Entidades principales:

- Cliente
- Vehiculo
- Recepcion
- Diagnostico
- Cotizacion
- Orden de trabajo
- Producto
- Compra
- Venta
- Factura
- Pago
- Garantia
- Auditoria

## Diapositiva 6: Flujo operativo

Diagnostico -> Cotizacion -> Orden -> Factura  
Inventario -> Venta -> Factura  
Compra -> Aumenta inventario

## Diapositiva 7: Seguridad

- Inicio de sesion.
- Tokens JWT.
- Roles.
- Permisos por modulo.
- Auditoria de acciones.

## Diapositiva 8: Reportes

Reportes graficos implementados:

- Ventas por periodo.
- Ordenes por estado.
- Productos con bajo stock.
- Ingresos por mes.
- Trabajos por mecanico.

## Diapositiva 9: Evidencias

Demostracion:

1. Login.
2. Panel principal.
3. Crear cliente y vehiculo.
4. Crear recepcion.
5. Crear diagnostico y cotizacion.
6. Aprobar cotizacion.
7. Facturar.
8. Ver reportes y auditoria.

## Diapositiva 10: Conclusiones

- Se implemento una base relacional normalizada.
- Se cubrieron los modulos principales del taller.
- Se agrego trazabilidad mediante auditoria.
- Se generaron reportes para toma de decisiones.
- El sistema queda preparado para despliegue web.

