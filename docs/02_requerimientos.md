# Requerimientos

## Requerimientos funcionales

RF-01. El sistema debe permitir iniciar sesion con usuario y contrasena.  
RF-02. El sistema debe controlar acceso mediante roles y permisos.  
RF-03. El sistema debe permitir registrar clientes fisicos y juridicos.  
RF-04. El sistema debe permitir registrar vehiculos asociados a clientes.  
RF-05. El sistema debe registrar la recepcion de un vehiculo en el taller.  
RF-06. El sistema debe permitir registrar diagnosticos tecnicos.  
RF-07. El sistema debe permitir crear cotizaciones a partir de diagnosticos.  
RF-08. El sistema debe permitir aprobar cotizaciones.  
RF-09. Al aprobar una cotizacion, el sistema debe generar una orden de trabajo.  
RF-10. El sistema debe permitir consultar ordenes de trabajo.  
RF-11. El sistema debe permitir generar facturas desde ventas o desde ordenes.  
RF-12. El sistema debe permitir registrar pagos de facturas.  
RF-13. El sistema debe permitir consultar productos e inventario.  
RF-14. El sistema debe permitir registrar compras a proveedores.  
RF-15. Al registrar una compra, el sistema debe aumentar el inventario.  
RF-16. Al registrar una venta, el sistema debe descontar inventario y generar factura.  
RF-17. El sistema debe permitir registrar garantias.  
RF-18. El sistema debe mostrar auditoria visible de operaciones.  
RF-19. El sistema debe mostrar reportes graficos.  
RF-20. El sistema debe permitir consultar configuracion general del taller.

## Requerimientos no funcionales

RNF-01. La base de datos debe usar PostgreSQL.  
RNF-02. La base de datos debe tener claves primarias y foraneas.  
RNF-03. La base de datos debe mantener integridad referencial.  
RNF-04. El backend debe exponer una API REST.  
RNF-05. La autenticacion debe usar tokens JWT.  
RNF-06. Las contrasenas deben almacenarse cifradas.  
RNF-07. El sistema debe registrar auditoria de operaciones importantes.  
RNF-08. La interfaz debe ser clara y usable para una demostracion academica.  
RNF-09. El sistema debe poder ejecutarse localmente.  
RNF-10. El sistema debe estar preparado para despliegue en Render y Neon.

## Reglas de negocio

RN-01. Un vehiculo pertenece a un cliente.  
RN-02. Una recepcion debe estar asociada a un cliente y vehiculo.  
RN-03. Un diagnostico debe nacer de una recepcion.  
RN-04. Una cotizacion puede generarse desde un diagnostico.  
RN-05. Una cotizacion aprobada puede generar una orden de trabajo.  
RN-06. Una orden de trabajo puede facturarse.  
RN-07. Una venta de producto genera factura automaticamente.  
RN-08. Una venta descuenta inventario.  
RN-09. Una compra aumenta inventario.  
RN-10. Un pago reduce el saldo de una factura.  
RN-11. Las acciones importantes deben quedar registradas en auditoria.

