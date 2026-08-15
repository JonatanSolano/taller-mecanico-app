# Manual de usuario

## Acceso al sistema

1. Abrir `http://localhost:4000`.
2. Ingresar usuario y contrasena.
3. Presionar `Entrar al sistema`.
4. Despues de validar las credenciales, el sistema abre el panel principal.

Usuario de prueba:

```text
admin / Admin12345
```

## Panel principal

El panel principal muestra indicadores:

- Vehiculos en taller.
- Ordenes pendientes.
- Ordenes atrasadas.
- Citas del dia.
- Ventas del dia.
- Ingreso mensual.
- Productos bajo stock.
- Facturas pendientes.

## Clientes

Permite consultar clientes registrados, filtrar resultados y crear nuevos clientes.

En la consulta de clientes se puede filtrar por:

- Busqueda general: nombre, identificacion, telefono, correo o direccion.
- Tipo de cliente: fisico o juridico.
- Estado: activo o inactivo.
- Datos de contacto: telefono, correo, contacto completo o contacto incompleto.
- Ordenamiento: nombre o fecha de registro.

Pasos:

1. Ir a `Crear cliente`.
2. Completar tipo, nombre, identificacion, telefono, correo y direccion.
3. Presionar `Guardar cliente`.

## Consultas

Las consultas del sistema cuentan con filtros combinables segun los datos disponibles de cada modulo.

Filtros generales:

- Busqueda por texto sobre los datos visibles de la tabla.
- Estado cuando la consulta incluye estados.
- Relacion principal cuando aplica, por ejemplo cliente, proveedor, marca, producto, usuario o modulo.
- Inventario cuando la consulta muestra existencias.
- Ordenamiento por texto, fecha o ID.
- Boton `Limpiar` para restaurar la consulta completa.

## Vehiculos

Permite registrar vehiculos asociados a un cliente.

Pasos:

1. Ir a `Crear vehiculo`.
2. Seleccionar cliente.
3. Completar placa, marca, modelo, ano, tipo, combustible, color y kilometraje.
4. Guardar.

## Recepcion

Registra el ingreso del vehiculo al taller.

Pasos:

1. Ir a `Crear recepcion`.
2. Seleccionar cliente y vehiculo.
3. Completar kilometraje, nivel de combustible, motivo y problema indicado.
4. Guardar recepcion.

## Diagnostico

Registra la revision tecnica del vehiculo.

Pasos:

1. Ir a `Crear diagnostico`.
2. Seleccionar recepcion y vehiculo.
3. Indicar problemas encontrados, pruebas, causas y recomendaciones.
4. Guardar diagnostico.

## Cotizacion

Permite crear una propuesta economica.

Pasos:

1. Ir a `Crear cotizacion`.
2. Seleccionar diagnostico, cliente y vehiculo.
3. Completar descripcion, cantidad y precio.
4. Guardar cotizacion.
5. Aprobar cotizacion cuando corresponda.

Al aprobar una cotizacion, se crea una orden de trabajo.

## Ordenes de trabajo

Permite consultar trabajos activos e historicos. Tambien se puede crear una orden directa desde el formulario `Crear orden`.

## Facturacion

Se puede facturar de dos formas:

- Venta de producto: genera venta y factura automaticamente.
- Facturar orden: genera factura desde una orden de trabajo.

## Inventario y compras

Inventario muestra productos, precios y existencias.

Para registrar compra:

1. Ir a `Registrar compra`.
2. Seleccionar proveedor y producto.
3. Indicar factura de proveedor, cantidad y costo.
4. Guardar compra.

El sistema aumenta el stock del producto.

## Pagos

1. Ir a `Registrar pago`.
2. Seleccionar factura pendiente.
3. Indicar monto, forma de pago y referencia.
4. Guardar.

## Garantias

Permite registrar garantias relacionadas con ordenes o productos.

## Reportes

La seccion `Graficos` muestra:

- Ventas por periodo.
- Ordenes por estado.
- Productos con bajo stock.
- Ingresos por mes.
- Trabajos por mecanico.

## Auditoria

La seccion `Auditoria` muestra eventos recientes realizados por los usuarios.
