# Apoyo para el viaje del profesor a Chincha

Sitio web de colecta de apoyo para el viaje del profesor a Chincha desarrollado con HTML, CSS, JavaScript y Supabase.

## Funcionalidades

- Página pública adaptable a celulares, tablets y computadoras.
- Información de la colecta para el viaje del profesor a Chincha, mostrando únicamente el total recaudado.
- Instrucciones para donar mediante Yape y botón para copiar el número.
- Registro de aportes con comprobante de imagen.
- Muro público que muestra únicamente aportes verificados.
- Panel administrativo con estadísticas, revisión de comprobantes, cambio de estados y exportación CSV.
- Comprobantes almacenados en un bucket privado.

## Configuración

1. Crea un proyecto en [Supabase](https://supabase.com).
2. Abre **SQL Editor > New query**, pega el contenido de `supabase/schema.sql` y ejecútalo.
3. En **Authentication > Users**, crea el usuario administrador y confirma su correo.
4. Copia el UUID del usuario creado. En SQL Editor ejecuta:
   ```sql
   insert into public.app_admins (user_id)
   values ('UUID-DEL-USUARIO-ADMIN');
   ```
   Reemplaza el valor por el UUID real. Solo los usuarios incluidos en `app_admins` podrán administrar aportes y ver comprobantes.
5. En **Authentication > Sign In / Providers**, desactiva los registros públicos si no necesitas que otras personas creen cuentas.
6. Abre `config.js` y reemplaza `SUPABASE_URL` y `SUPABASE_ANON_KEY` por los valores de **Project Settings > API**. Configura el número y titular de Yape.
7. Publica la carpeta en Vercel o Netlify. La ruta `/admin` está configurada para mostrar `admin.html`.
8. Haz una prueba real con una aporte pequeña y verifica el flujo completo desde `/admin`.

## Seguridad

- La clave `anon public` está diseñada para estar en el navegador; nunca coloques la `service_role` en `config.js`.
- El público puede registrar aportes pendientes, pero no leer ni modificar la tabla.
- La vista pública expone únicamente aportes verificados y campos seleccionados.
- Los comprobantes están en un bucket privado.
- La administración está restringida a los UUID registrados en `app_admins`; iniciar sesión por sí solo no concede permisos.
- Usa una contraseña larga y única para la cuenta administradora.

## Cambiar datos de la campaña

Edita `config.js`:

- `YAPE_NUMERO`: número asociado a Yape.
- `YAPE_TITULAR`: nombre del titular.

## Nota para una instalación ya existente

Si ya ejecutaste una versión anterior del SQL, vuelve a ejecutar el archivo actualizado para crear `app_admins` y reemplazar las políticas. Después registra el UUID del administrador en `app_admins`. No borres la tabla `donations` ni el bucket si deseas conservar los registros y comprobantes existentes.
