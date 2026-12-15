# Hair History

Expediente digital de clientes para estéticas mexicanas (PWA, sin build: HTML + CSS + JS).
Sitio: https://gaelporflo.github.io/Hair-history/

## Qué hace
- Cada estilista entra con **su propia cuenta**. La app la saluda por su nombre.
- Todas las estilistas de un salón ven los mismos clientes; cada cliente y cada visita guarda **quién la registró / atendió**.
- Fotos de antes y después (Supabase Storage, miniaturas y URLs firmadas), fórmulas, cortes, tratamientos y recordatorio "Por regresar".
- Borrar clientes (con sus visitas y fotos) y visitas, con reglas por rol.
- **Nueva visita** permite crear al cliente en el mismo formulario.
- Formularios con opciones exactas (listas y “Otro” con cuadro de texto).
- Borradores automáticos: lo que escribes (y las fotos) se guarda solo en el dispositivo y se recupera si la app se cierra.
- **Agenda** con calendario de calor (los días más ocupados se ven más oscuros), filtro por estilista, citas con estados (agendada, atendida, cancelada, no asistió), aviso si se empalma con otra cita y botón “Iniciar visita” desde la cita.
- **Cobro** en cada visita (monto y forma de pago) y pantalla de **Ventas** por día, semana, mes y año.
- **Cuentas de cliente y reservas en línea (v9)**: la pantalla de inicio separa “Soy cliente” y “Soy de la estética”. La clienta crea su cuenta, elige salón, estilista (o “sin preferencia”), servicio, día y hora, y manda una **solicitud**. Queda “por confirmar” hasta que la estética la **acepte o rechace** (con mensaje opcional). Al aceptar se crea la cita en la agenda y se enlaza (o crea) su registro de cliente.
- La clienta **solo ve sus propias citas** (fecha, servicio, estilista, estado y la respuesta de la estética). Historial, fórmulas, fotos, notas y cobros se quedan con la estética; la base de datos no se los entrega.
- **Cuenta demo** en la pantalla de inicio: “Demo estética” y “Demo cliente”, con botón para cambiar de vista. Viven solo en la memoria de la pestaña (`js/demo.js`). No usan Supabase, correos ni contraseñas, y al salir o cerrar la pestaña todo desaparece.
- Interfaz de celular (barra inferior) y de laptop (barra lateral, lista + detalle) a partir de 1024 px de ancho.

## Roles y permisos
| Acción | Administradora | Estilista |
|---|---|---|
| Ver clientes y visitas del salón | Sí | Sí |
| Crear / editar clientes | Sí | Sí |
| Crear visitas | Sí (a su nombre) | Sí (a su nombre) |
| Editar / borrar visita | Cualquiera | Solo las suyas |
| Borrar cliente | Cualquiera | Solo si ella lo registró y todas las visitas son suyas |
| Ver citas del salón / agendar | Sí | Sí |
| Editar / cancelar / borrar cita | Cualquiera | Las suyas o las que agendó |
| Pantalla Ventas | Todo el salón, por estilista, forma de pago, CSV | Solo **sus** ventas |
| Equipo (agregar / desactivar), nombre del salón, zona de pruebas | Sí | No |
| Reservas en línea: activar, horario y días | Sí | No |
| Aceptar / rechazar solicitudes | Todas | Las dirigidas a ella o “sin preferencia” |

Cuenta de cliente: sin acceso a tablas; solo a sus propias citas mediante funciones de la base de datos.

Los precios viven en una tabla aparte (`hairhistory_ventas`) con RLS: aunque alguien abra la consola del navegador, una estilista solo recibe sus propios cobros.
Las reglas viven en la base de datos (RLS y triggers), no solo en la pantalla.

## Estructura
```
index.html  sw.js  manifest.webmanifest
css/app.css   js/app.js   js/reservas.js   js/demo.js   vendor/supabase.js   img/
sql/01_esquema … 08_clientes_y_reservas
```

## Supabase (prefijo `hairhistory_`)
- Tablas: `hairhistory_salones`, `hairhistory_staff`, `hairhistory_clientes`, `hairhistory_visitas`, `hairhistory_citas`, `hairhistory_ventas`, `hairhistory_cuentas`, `hairhistory_solicitudes`.
- Funciones (`sb.rpc`): `hairhistory_equipo`, `hairhistory_agregar_estilista`, `hairhistory_estado_estilista`, `hairhistory_cambiar_mi_nombre`; para clientes: `hairhistory_salones_reservas`, `registrar_cuenta`, `mi_cuenta`, `cliente_estilistas`, `cliente_ocupado`, `cliente_solicitar`, `cliente_mis_citas`, `cliente_cancelar`, `cliente_actualizar`; para la estética: `aceptar_solicitud`, `rechazar_solicitud`.
- Bucket privado: `hairhistory-fotos` (carpeta por salón).
- En el código solo van la URL y la clave **publishable**. Nunca subas la clave `secret`/`service_role` ni la contraseña de la base de datos.

### Orden de los SQL (SQL Editor de Supabase)
1. `01_esquema.sql` 2. `02_funciones.sql` 3. `03_politicas.sql` 4. `04_storage.sql`
5. Edita `05_primer_admin.sql` **solo dentro del SQL Editor** (tu correo, tu nombre, nombre del salón) y ejecútalo una vez. No guardes tu correo real en GitHub.
6. (Opcional) `06_limpieza_version_anterior.sql` borra la tabla `clients` y la política de la versión anterior.

7. `07_agenda_y_ventas.sql` (v7): crea citas y ventas con sus permisos. Córrelo **antes** de subir la v7.
8. `08_clientes_y_reservas.sql` (v9): cuentas de cliente, solicitudes y horario de reservas. Córrelo **antes** de subir la v9 (rol `postgres`).

Los SQL son idempotentes. Un cambio nuevo va en un archivo nuevo (`09_…`), nunca editando uno viejo.

### Agregar una estilista
1. Supabase → Authentication → Users → Add user (correo + contraseña, marca *Auto Confirm User*).
2. En la app: Ajustes → Equipo → Agregar estilista (correo + nombre).

### Registros públicos (desde la v9)
Para que las clientas puedan crear cuenta, **activa** Authentication → Sign In / Providers → "Allow new users to sign up" y deja prendido "Confirm email". Es seguro porque una cuenta nueva no está en `hairhistory_staff`: todas las políticas le devuelven vacío y solo puede usar las funciones de cliente. Opcional: en Authentication → URL Configuration pon como Site URL la dirección de GitHub Pages.
El enlace para compartir con clientas está en Ajustes → Reservas en línea (`?s=<id del salón>` preselecciona tu salón).

### Privacidad
Estás guardando datos personales de clientas: publica un aviso de privacidad (LFPDPPP). El registro solo incluye una casilla de consentimiento.

## Publicar
Sube el contenido de esta carpeta a la raíz del repo (rama `main`; Settings → Pages → Deploy from branch → `main` / root).
Mensaje de commit sugerido: `Hair History v9: cuentas de cliente y reservas en línea`.

## Versiones y caché
Cada cambio: sube `?v=N` de `css/app.css`, `js/app.js` y `vendor/supabase.js` en `index.html`, y el nombre `CACHE` en `sw.js` (`hairhistory-vN`). Si no, el celular sigue mostrando la versión anterior.

## Historial
- v9: cuentas de cliente, reservas en línea con aceptación de la estética, ajustes de horario, demo con vista de cliente y de estética. Requiere `08_clientes_y_reservas.sql` y activar registros en Supabase Auth.
- v8: pantalla de inicio con “Iniciar sesión” y “Probar cuenta demo” (demo local, sin base de datos real). No requiere SQL nuevo.
- v7: agenda (calendario por ocupación, citas, estados), cobro en cada visita, pantalla de ventas para administración y “Mis ventas” para cada estilista. Requiere `07_agenda_y_ventas.sql`.
- v6: alta rápida de cliente en Nueva visita, borradores automáticos, opciones exactas con “Otro”, encuadre en celular (campos a 16 px), encabezados y botón de guardar fijos, versión de escritorio.
- v5: cuentas por estilista, atribución de visitas, borrar clientes, estructura según la guía.
