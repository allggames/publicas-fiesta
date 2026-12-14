# Públicas Fiesta

Directorio público de promotores con buscador y contacto por WhatsApp. Admin separado con registro, edición, orden, activación y eliminación.

## Activar
1. En el SQL Editor del proyecto Supabase bhrdmfvtaruiqjvzmsxf, ejecutar supabase/schema.sql **una sola vez**.
2. En Authentication > Users, crear el usuario administrador con correo y contraseña y confirmar su correo. Desactivar el registro público si no se utiliza.
3. Ejecutar en SQL Editor, sustituyendo TU_CORREO por el correo real:
   ```sql
   insert into public.fiesta_admins (user_id)
   select id from auth.users where email = 'TU_CORREO'
   on conflict do nothing;
   ```
   Comprobar que el usuario quedó registrado en fiesta_admins.
4. Copiar exclusivamente la publishable key (sb_publishable_...) del proyecto a config.js. Nunca publicar service_role, secret ni contraseñas.
5. En Settings > Pages, configurar Deploy from a branch > main > / (root).
6. Probar el sitio público y /admin/; crear un perfil inactivo, comprobar que no aparece en público, activarlo con consentimiento y verificar el enlace de WhatsApp.

La lista pública solo permite lectura de perfiles activos. Las escrituras requieren pertenencia a fiesta_admins; el login no otorga permisos automáticamente. Los números publicados son accesibles públicamente. El nombre y los colores son provisionales. Foto por URL HTTPS; subida directa de archivos y métricas pendientes. La sesión del administrador vence al expirar el access token y se vuelve a iniciar sesión.

## Fotos desde archivos
Ejecutar una vez `supabase/fotos.sql` en SQL Editor del mismo proyecto. Crea un bucket público para fotos autorizadas y permite subir únicamente a administradores. Se convierten a JPEG, con lado mayor de hasta 1000 px. Las fotos previas por URL siguen funcionando. Quitar o reemplazar una foto cambia su referencia, pero no elimina el archivo anterior del bucket; puede eliminarse manualmente en Storage si corresponde. Los enlaces a las fotos son públicos incluso cuando un perfil está desactivado.
