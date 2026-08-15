# Casos de uso

## Actores

- Administrador: gestiona usuarios, configuracion, reportes y auditoria.
- Recepcionista: registra clientes, vehiculos y recepciones.
- Mecanico: registra diagnosticos y trabajos.
- Vendedor/Cajero: registra ventas, facturas y pagos.
- Encargado de inventario: registra compras y consulta stock.
- Gerente: consulta reportes y toma decisiones.

## Casos de uso principales

### CU-01 Iniciar sesion

Actor: Usuario del sistema  
Descripcion: Permite validar credenciales y obtener acceso al sistema.  
Resultado: Sesion iniciada con permisos asignados.

### CU-02 Registrar cliente y vehiculo

Actor: Recepcionista  
Descripcion: Registra datos del cliente y su vehiculo.  
Resultado: Cliente y vehiculo disponibles para recepcion.

### CU-03 Registrar recepcion

Actor: Recepcionista  
Descripcion: Registra el ingreso del vehiculo, motivo de visita y problema indicado.  
Resultado: Recepcion creada.

### CU-04 Registrar diagnostico

Actor: Mecanico  
Descripcion: Registra problemas encontrados, pruebas realizadas, causas y recomendaciones.  
Resultado: Diagnostico tecnico registrado.

### CU-05 Crear y aprobar cotizacion

Actor: Vendedor / Administrador  
Descripcion: Genera una cotizacion desde el diagnostico y la aprueba.  
Resultado: Cotizacion aprobada y orden de trabajo generada.

### CU-06 Facturar orden de trabajo

Actor: Cajero  
Descripcion: Genera factura desde una orden de trabajo.  
Resultado: Factura pendiente de pago.

### CU-07 Registrar venta de repuesto

Actor: Vendedor  
Descripcion: Registra venta de producto, descuenta inventario y genera factura.  
Resultado: Venta y factura creadas.

### CU-08 Registrar compra

Actor: Encargado de inventario  
Descripcion: Registra compra a proveedor y aumenta existencia del producto.  
Resultado: Inventario actualizado.

### CU-09 Consultar reportes

Actor: Gerente  
Descripcion: Consulta ventas por periodo, ordenes por estado, bajo stock, ingresos y trabajos por mecanico.  
Resultado: Reportes graficos disponibles.

### CU-10 Consultar auditoria

Actor: Administrador  
Descripcion: Consulta eventos registrados por el sistema.  
Resultado: Trazabilidad de acciones.

## Diagrama de casos de uso

```mermaid
flowchart LR
  Administrador((Administrador))
  Recepcionista((Recepcionista))
  Mecanico((Mecanico))
  Cajero((Vendedor/Cajero))
  Inventario((Encargado inventario))
  Gerente((Gerente))

  Login[Iniciar sesion]
  Clientes[Registrar clientes]
  Vehiculos[Registrar vehiculos]
  Recepcion[Registrar recepcion]
  Diagnostico[Registrar diagnostico]
  Cotizacion[Crear cotizacion]
  Aprobar[Aprobar cotizacion]
  Orden[Generar orden]
  Factura[Facturar]
  Pago[Registrar pago]
  Venta[Registrar venta]
  Compra[Registrar compra]
  Stock[Actualizar inventario]
  Garantia[Registrar garantia]
  Reportes[Consultar reportes]
  Auditoria[Consultar auditoria]
  Config[Gestionar configuracion]

  Administrador --> Login
  Recepcionista --> Login
  Mecanico --> Login
  Cajero --> Login
  Inventario --> Login
  Gerente --> Login

  Recepcionista --> Clientes
  Recepcionista --> Vehiculos
  Recepcionista --> Recepcion
  Mecanico --> Diagnostico
  Cajero --> Cotizacion
  Administrador --> Aprobar
  Aprobar --> Orden
  Cajero --> Factura
  Cajero --> Pago
  Cajero --> Venta
  Inventario --> Compra
  Compra --> Stock
  Venta --> Stock
  Cajero --> Garantia
  Gerente --> Reportes
  Administrador --> Auditoria
  Administrador --> Config
```

