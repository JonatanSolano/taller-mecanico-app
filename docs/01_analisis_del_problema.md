# Analisis del problema

## Contexto

Centro Motor es un taller mecanico que requiere controlar sus operaciones diarias de forma ordenada, segura y centralizada. En un taller de este tipo se manejan clientes, vehiculos, recepciones, diagnosticos, cotizaciones, ordenes de trabajo, inventario, compras, ventas, facturas, pagos, garantias y reportes.

Cuando estos procesos se administran con hojas de calculo, documentos sueltos o registros manuales, aparecen problemas como duplicidad de datos, perdida de informacion, dificultad para consultar historiales y poca trazabilidad sobre quien realizo cada operacion.

## Situacion problematica

El taller necesita una solucion que permita:

- Registrar clientes y vehiculos.
- Controlar la recepcion de vehiculos.
- Crear diagnosticos tecnicos.
- Generar cotizaciones.
- Aprobar cotizaciones y convertirlas en ordenes de trabajo.
- Facturar servicios y ventas de repuestos.
- Controlar inventario y compras.
- Registrar pagos.
- Consultar reportes gerenciales.
- Mantener auditoria de operaciones.

## Problema principal

La falta de un sistema integrado provoca que los datos del taller esten dispersos y que los procesos no tengan seguimiento completo desde que el vehiculo ingresa hasta que se factura el trabajo.

## Objetivo general

Desarrollar un sistema web con base de datos PostgreSQL que permita administrar las operaciones principales de Centro Motor, garantizando integridad de datos, seguridad, trazabilidad y consulta de reportes.

## Objetivos especificos

- Disenar una base de datos relacional normalizada.
- Implementar autenticacion, roles y permisos.
- Registrar el flujo operativo del taller.
- Controlar inventario, compras y ventas.
- Generar facturas y pagos.
- Mostrar reportes con graficos.
- Registrar auditoria visible para seguimiento administrativo.

## Alcance

El sistema cubre:

- Clientes
- Vehiculos
- Recepciones
- Diagnosticos
- Cotizaciones
- Ordenes de trabajo
- Productos e inventario
- Compras
- Ventas
- Facturas
- Pagos
- Garantias
- Auditoria
- Reportes graficos

## Limitaciones

- El frontend demostrable principal es una app web servida en `/app-test`.
- Flutter queda como base inicial, pero se mantiene en pausa por estabilidad de entorno.
- La base de datos se encuentra en Neon PostgreSQL, no localmente.
- La aplicacion requiere conexion a internet para acceder a la base de datos en la nube.

