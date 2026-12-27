# Aparta

App en español para ventas por apartados, construida con React Native, Expo y Expo Router.

## Ejecutar

Necesitas Docker para el API y la base de datos.

```sh
pnpm install
pnpm run backend:up
pnpm run ios
```

`pnpm run backend:up` levanta PostgreSQL y el API en `http://localhost:8080`, con una cuenta de demostración (`demo@aparta.sv`). `pnpm run ios` compila la app nativa y la abre en un simulador; `pnpm run android` hace lo mismo en Android. Cuando ya está instalada, `pnpm start` arranca solo Metro.

En desarrollo la app encuentra el API en la misma computadora que Metro. Para compilar en producción define `EXPO_PUBLIC_API_URL` con la dirección pública del API; sin ella la app no puede conectarse.

La web (landing y panel) es un proyecto aparte en `web/`, con TanStack Start y Tailwind. Consulta `web/README.md`.

## Pantallas

- **Hoy:** saldo por cobrar, cobros del día, apartados listos, próximas entregas y últimos abonos.
- **Apartados:** lista virtualizada con búsqueda, filtros y saldo individual. Abre el detalle para registrar abonos, compartir y confirmar una entrega.
- **Productos:** lista con fotos, categorías y precios; agrega productos con fotos de la galería o de la cámara y toca «Apartar» para reservarlos a un cliente.
- **Clientes:** directorio de clientes, sus saldos y su historial de abonos.
- **Reportes:** cobros por periodo, saldo pendiente, productos más apartados y clientes.

La app usa pestañas nativas en iOS y Android. Los detalles usan navegación de stack con gesto de regreso; los formularios se presentan como modales nativos y la ayuda como una hoja en iOS. Las entradas se ajustan al teclado. Los controles tienen respuesta al pulsar y las acciones guardadas tienen feedback háptico cuando el dispositivo lo permite. Las pestañas cambian sin animaciones personalizadas y el movimiento reducido se respeta.

## Organización

- `app/`: rutas y layouts de Expo Router; cada pestaña conserva su navegación.
- `src/domain/`: tipos, datos de ejemplo, reglas de apartados, clientes, resumen, validación, transiciones del negocio y enlaces del cliente. Funciones puras con pruebas.
- `src/utils/`: formato de montos, fechas y teléfonos, búsqueda sin acentos, y colecciones.
- `src/queries/`: consultas y cambios optimistas con TanStack Query.
- `src/state/`: sesión, tema y avisos.
- `src/services/`: llamadas al API, sesión segura, biometría, haptics, fotos y compartir.
- `src/features/`, `src/screens/`, `src/components/`: interfaz.
- `backend/`: API en Go con PostgreSQL. Sus migraciones están en `backend/internal/db/migrations/`.
- `web/`: landing y panel del negocio para el navegador.

Las reglas del proyecto (incluida la de no escribir comentarios en el código) están en `CLAUDE.md`.

## Rendimiento

- Los productos se consultan con un índice (`Map`) en lugar de buscarlos en cada fila.
- Las listas de apartados y clientes están virtualizadas, con filas memorizadas y búsqueda diferida; las claves de búsqueda se calculan una vez por apartado.
- El resumen se calcula en una sola pasada y solo se recalcula cuando cambia el negocio.
- Los avisos tienen su propio contexto, así que mostrar uno no vuelve a dibujar la app.
- Los cambios se ven al instante y se envían al API; si falla el envío, la pantalla vuelve al estado anterior y muestra un aviso.

## Datos y enlaces

Cada negocio tiene una cuenta, con correo y contraseña o con Apple en iOS. Los productos, clientes, apartados y abonos se guardan en PostgreSQL a través del API, así que son los mismos en todos los teléfonos y en la web. La app necesita conexión para cargar y guardar.

En el dispositivo solo quedan la sesión, en el almacenamiento seguro del sistema, y la apariencia elegida. El acceso con Face ID o huella es opcional. Eliminar la cuenta borra sus datos del servidor; borrar la app no.

Las fotos se ajustan a un máximo de 960 píxeles, se comprimen como JPEG y se suben al API, que las guarda en `UPLOAD_DIR`. El permiso de cámara se solicita al tomar una foto; cambiar los textos de permisos requiere una nueva compilación. El API entrega miniaturas con `?w=160`, `?w=320` o `?w=640`, y borra las fotos de una cuenta cuando se elimina.

Compartir un apartado envía por la hoja del sistema (WhatsApp, Mensajes, etc.) un texto con el producto, el precio, lo abonado, el saldo, la fecha de entrega y los últimos abonos. Incluye un enlace a una página del API (`/public/apartados/…`) que siempre muestra el saldo actual y se abre sin cuenta ni app. Cualquiera que tenga el enlace puede verla, y deja de funcionar si se cancela el apartado. Si no se puede crear el enlace, se envía solo el texto, que es una copia del momento.

En producción, define `PUBLIC_BASE_URL` en el API para que los enlaces y las fotos usen su dirección pública. Sin ella, los enlaces llevan la dirección local de tu computadora: WhatsApp los muestra como texto y tus clientes no pueden abrirlos. Para enviar correos de restablecimiento de contraseña necesitas `RESEND_API_KEY` y `MAIL_FROM`.

La imagen de Docker del API arranca con `ENV=production` y no inicia sin `DATABASE_URL` y un `JWT_SECRET` propio de al menos 32 caracteres; `docker-compose.yml` usa `ENV=development`. En producción ningún otro sitio puede llamar al API desde el navegador, salvo los que declares en `ALLOWED_ORIGINS`.

El API limita los intentos por dirección IP y solo cree en `X-Forwarded-For` cuando la petición llega desde una red privada. Si tu proxy usa una dirección pública, decláralo en `TRUSTED_PROXIES` (direcciones o rangos CIDR separados por comas; `none` para no confiar en ninguno).

Las pruebas del API que necesitan PostgreSQL se ejecutan si defines `TEST_DATABASE_URL` con una base vacía; sin ella se omiten.

## Aparta Pro: solo en la web

Pro se compra y se usa en la versión web. La app de iOS y Android es gratuita, tiene las mismas funciones para todas las cuentas y no muestra precios ni enlaces de compra. En Cuenta, una fila informativa muestra la suscripción como Gratis o Activa, sin botón ni mención de la web.

- La landing con precios es `/` en `web/`. `/pro` es el portal: prueba de 14 días, pago, cierre del mes y descargas CSV.
- La marca de los enlaces (logo, color y mensaje) es gratis para todas las cuentas. Se edita en Cuenta, en la app y en la web.
- Las pantallas de compra viven solo en `web/`. `tests/native-store-policy.test.ts` falla si la app nativa alcanza textos o módulos de venta.
- Ninguna función de la app nativa debe depender del plan. Apple exige compra integrada (regla 3.1.1) para desbloquear funciones dentro de la app.
- Los pagos son de un mes o un año, sin renovación automática. El servidor fija el precio, verifica la firma `wompi_hash` y acredita cada pago una sola vez.

Variables del API para cobrar:

| Variable | Valor |
| --- | --- |
| `WOMPI_CLIENT_ID` | App ID del negocio en panel.wompi.sv |
| `WOMPI_CLIENT_SECRET` | API Secret del mismo negocio |
| `WEB_APP_URL` | URL pública de la web, por ejemplo `https://tu-dominio.com` |
| `PUBLIC_BASE_URL` | URL pública HTTPS del API; Wompi avisa en `/billing/webhooks/wompi` |
| `ALLOWED_ORIGINS` | La misma URL de la web |
| `PASSWORD_RESET_URL` | `https://tu-dominio.com/reset-password`, para que las cuentas creadas con Apple puedan definir una contraseña y entrar en la web |

Sin las cuatro primeras, el portal funciona pero no ofrece pagar. Con `ENV=production` se rechazan los pagos de prueba. El proxy debe dejar pasar el encabezado `wompi_hash` (nginx necesita `underscores_in_headers on`).

## Validación

```sh
pnpm run check
pnpm run doctor
pnpm run build
```

React Doctor corre sin telemetría. Las pruebas cubren saldos, estados, filtros y búsqueda, clientes, validación de formularios, transiciones del negocio, consultas y cambios optimistas, reportes, el resumen y la regla de no usar comentarios. La app se abrió en el simulador de iOS para inspeccionar pestañas, listas, detalle y formularios. La vibración, el teclado y el rendimiento de las animaciones deben verificarse también en un dispositivo físico y una compilación de producción.
