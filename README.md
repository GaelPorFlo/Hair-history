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
- **Cuenta demo** en la pantalla de inicio: un salón de ejemplo que vive solo en la memoria de la pestaña (`js/demo.js`). No usa Supabase, correos ni contraseñas, y al salir o cerrar la pestaña todo desaparece.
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

Los precios viven en una tabla aparte (`hairhistory_ventas`) con RLS: aunque alguien abra la consola del navegador, una estilista solo recibe sus propios cobros.
Las reglas viven en la base de datos (RLS y triggers), no solo en la pantalla.

## Estructura
```
index.html  sw.js  manifest.webmanifest
css/app.css   js/app.js   js/demo.js   vendor/supabase.js   img/
sql/01_esquema … 07_agenda_y_ventas
```

## Supabase (prefijo `hairhistory_`)
- Tablas: `hairhistory_salones`, `hairhistory_staff`, `hairhistory_clientes`, `hairhistory_visitas`, `hairhistory_citas`, `hairhistory_ventas`.
- Funciones (`sb.rpc`): `hairhistory_equipo`, `hairhistory_agregar_estilista`, `hairhistory_estado_estilista`, `hairhistory_cambiar_mi_nombre`.
- Bucket privado: `hairhistory-fotos` (carpeta por salón).
- En el código solo van la URL y la clave **publishable**. Nunca subas la clave `secret`/`service_role` ni la contraseña de la base de datos.

### Orden de los SQL (SQL Editor de Supabase)
1. `01_esquema.sql` 2. `02_funciones.sql` 3. `03_politicas.sql` 4. `04_storage.sql`
5. Edita `05_primer_admin.sql` **solo dentro del SQL Editor** (tu correo, tu nombre, nombre del salón) y ejecútalo una vez. No guardes tu correo real en GitHub.
6. (Opcional) `06_limpieza_version_anterior.sql` borra la tabla `clients` y la política de la versión anterior.

7. `07_agenda_y_ventas.sql` (v7): crea citas y ventas con sus permisos. Córrelo **antes** de subir la v7.

Los SQL son idempotentes. Un cambio nuevo va en un archivo nuevo (`08_…`), nunca editando uno viejo.

### Agregar una estilista
1. Supabase → Authentication → Users → Add user (correo + contraseña, marca *Auto Confirm User*).
2. En la app: Ajustes → Equipo → Agregar estilista (correo + nombre).
3. Mantén desactivados los registros públicos (Authentication → Sign In / Providers → "Allow new users to sign up" apagado).

## Publicar
Sube el contenido de esta carpeta a la raíz del repo (rama `main`; Settings → Pages → Deploy from branch → `main` / root).
Mensaje de commit sugerido: `Hair History v8: cuenta demo en la pantalla de inicio`.

## Versiones y caché
Cada cambio: sube `?v=N` de `css/app.css`, `js/app.js` y `vendor/supabase.js` en `index.html`, y el nombre `CACHE` en `sw.js` (`hairhistory-vN`). Si no, el celular sigue mostrando la versión anterior.

## Historial
- v8: pantalla de inicio con “Iniciar sesión” y “Probar cuenta demo” (demo local, sin base de datos real). No requiere SQL nuevo.
- v7: agenda (calendario por ocupación, citas, estados), cobro en cada visita, pantalla de ventas para administración y “Mis ventas” para cada estilista. Requiere `07_agenda_y_ventas.sql`.
- v6: alta rápida de cliente en Nueva visita, borradores automáticos, opciones exactas con “Otro”, encuadre en celular (campos a 16 px), encabezados y botón de guardar fijos, versión de escritorio.
- v5: cuentas por estilista, atribución de visitas, borrar clientes, estructura según la guía.
