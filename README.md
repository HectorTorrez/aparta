# Aparta

Una app en español para vendedores que reciben apartados por WhatsApp o Instagram. Hecha con React Native y Expo para iOS, Android y web.

## Ejecutar

```sh
npm install
npm start
```

Abre el proyecto en Expo Go o usa `npm run ios`, `npm run android` o `npm run web`. Para generar la versión web: `npm run build`.

## Incluye

- Panel con apartados activos, total abonado, saldo por cobrar y apartados pagados.
- Catálogo con foto, categoría y precio. Agrega productos con una URL de imagen HTTPS.
- Creación de apartados con cliente, teléfono opcional, producto, primer abono y fecha de entrega.
- Registro de abonos, historial, saldo calculado y confirmación de entrega.
- Búsqueda y filtros de estado, directorio de clientes y edición del perfil local.
- Enlace de consulta del cliente que abre en web sin instalar la app.
- Persistencia local con AsyncStorage y datos de ejemplo al iniciar por primera vez.

## Alcance de esta versión

El perfil es local, sin autenticación ni servidor. Los datos permanecen en el navegador o dispositivo donde se registran; no se sincronizan entre dispositivos. Borrar los datos de la aplicación también elimina sus registros.

El enlace del cliente contiene una copia de su apartado en el fragmento de la URL. No se actualiza automáticamente: hay que generar y enviar otro enlace después de un abono. No es un comprobante verificable y cualquier persona que tenga el enlace puede ver los datos incluidos. Para compartir desde la app nativa, configura `EXPO_PUBLIC_CLIENT_URL` con la URL pública de la versión web. En web se usa la URL actual; un enlace de localhost solo funciona en el mismo equipo.

Para operar con saldos en vivo y cuentas reales hace falta integrar autenticación, base de datos y enlaces privados con tokens. Esta entrega es un prototipo funcional local.

## Validación

```sh
npm run typecheck
npm test
npm run build
```

La interfaz se adapta a teléfono, tablet y escritorio. La interacción, el teclado y las áreas seguras en iOS y Android requieren una prueba final en dispositivos físicos.

## Organización del código

`App.tsx` solo configura los providers y elige entre el negocio y la consulta del cliente.

- `src/screens/`: composición de pantallas.
- `src/layout/`: navegación lateral, barra superior y navegación móvil.
- `src/features/`: apartados, productos y perfil, con formularios y estado local propio.
- `src/components/`: controles compartidos, modal y avisos.
- `src/state/`: estado del negocio y ciclo de carga/guardado.
- `src/services/`: almacenamiento y compartir mediante APIs de la plataforma.
- `src/domain/`: formato y validación de enlaces, sin dependencias de React Native.
- `src/theme.ts`: colores y estilos compartidos; cada componente conserva sus estilos específicos.

## Calidad y movimiento

`npm run doctor` ejecuta React Doctor localmente sin enviar telemetría. El diagnóstico de esta reorganización está en [docs/react-doctor.md](docs/react-doctor.md).

Se aplicó la guía `animate-expo`: botones con respuesta de 120 ms, avisos con entrada/salida breve, soporte de movimiento reducido y pestañas sin animaciones. Las animaciones usan Reanimated y solo cambian opacidad y transformaciones.
