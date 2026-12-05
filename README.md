# Aparta

App en español para ventas por apartados, construida con React Native, Expo y Expo Router.

## Ejecutar

```sh
pnpm install
pnpm run ios
```

`pnpm run ios` arranca Metro y abre Expo Go en un simulador de iOS. También puedes usar `pnpm start` para escanear el QR en un teléfono, `pnpm run android` o `pnpm run web`.

## Pantallas

- **Resumen:** saldo por cobrar, cobros del día, apartados listos, próximas entregas y últimos abonos.
- **Apartados:** lista virtualizada con búsqueda, filtros y saldo individual. Abre el detalle para registrar abonos, compartir y confirmar una entrega.
- **Productos:** catálogo con fotos, categorías y precios; agrega productos con fotos de la galería o de la cámara y toca «Apartar» para reservarlos a un cliente.
- **Clientes:** directorio de clientes y sus saldos.

La app usa pestañas nativas en iOS y Android. Los detalles usan navegación de stack con gesto de regreso; los formularios se presentan como modales nativos y la ayuda como una hoja en iOS. Las entradas se ajustan al teclado. Los controles tienen respuesta al pulsar y las acciones guardadas tienen feedback háptico cuando el dispositivo lo permite. Las pestañas cambian sin animaciones personalizadas y el movimiento reducido se respeta.

## Organización

- `app/`: rutas y layouts de Expo Router; cada pestaña conserva su navegación.
- `src/domain/`: tipos, datos de ejemplo, reglas de apartados, clientes, resumen, validación, transiciones del negocio y enlaces del cliente. Funciones puras con pruebas.
- `src/utils/`: formato de montos, fechas y teléfonos, búsqueda sin acentos, colecciones y guardado diferido.
- `src/state/`: contextos separados para el negocio, el índice de productos, las acciones, la carga y los avisos, para que cada pantalla solo se vuelva a dibujar cuando cambia lo que usa.
- `src/services/`: almacenamiento, haptics, fotos y compartir por las APIs de la plataforma.
- `src/features/`, `src/screens/`, `src/components/`: interfaz.

Las reglas del proyecto (incluida la de no escribir comentarios en el código) están en `CLAUDE.md`.

## Rendimiento

- Los productos se consultan con un índice (`Map`) en lugar de buscarlos en cada fila.
- Las listas de apartados y clientes están virtualizadas, con filas memorizadas y búsqueda diferida; las claves de búsqueda se calculan una vez por apartado.
- El resumen se calcula en una sola pasada y solo se recalcula cuando cambia el negocio.
- Los avisos tienen su propio contexto, así que mostrar uno no vuelve a dibujar la app.
- Los cambios se guardan con un retraso de 300 ms que agrupa escrituras seguidas, y se guardan de inmediato al pasar la app a segundo plano.

## Datos y enlaces

Esta versión usa un perfil local y datos de ejemplo. AsyncStorage guarda los datos en el dispositivo o navegador actual. No hay autenticación, servidor ni sincronización entre dispositivos. Borrar los datos de la app elimina sus registros.

Las fotos se ajustan a un máximo de 960 píxeles y se comprimen como JPEG. En iOS y Android, las fotos guardadas se copian al directorio de documentos de la app; en web se guardan con los datos del catálogo en el navegador. La cámara web depende del soporte del navegador y del dispositivo. Los permisos de cámara se solicitan al tomar una foto; los textos de permisos nativos requieren una nueva compilación para aplicarse. Las fotos locales no se incluyen en los enlaces compartidos, para mantenerlos pequeños y evitar rutas que solo existen en el dispositivo; la consulta muestra el nombre del producto con un ícono.

El enlace del cliente incluye una copia de su apartado en el fragmento de la URL. No se actualiza automáticamente: genera otro después de un abono. Cualquier persona con el enlace puede consultar los datos incluidos. No es un comprobante verificable.

Los enlaces abren `/apartado`, una página de consulta sin navegación del vendedor ni acceso a sus datos locales. Si no hay enlace o está dañado, se muestra un mensaje para solicitar uno completo al vendedor.

Durante el desarrollo, `.env.local` puede definir `EXPO_PUBLIC_CLIENT_URL=http://localhost:8081` y la web se inicia con `pnpm run web -- --port 8081`. Esa dirección funciona en el simulador iOS y en el navegador del mismo equipo; no es accesible para clientes externos. En un teléfono físico se necesita la IP local del equipo en la misma red.

La publicación está pendiente. Cuando se publique, se sustituirá `EXPO_PUBLIC_CLIENT_URL` por la URL pública y se reiniciará Metro (o se recompilará la app). Si no hay URL configurada, el botón avisa que la página aún no está disponible; nunca reemplaza el enlace por un texto de saldo.

## Validación

```sh
pnpm run check
pnpm run doctor
pnpm run build
pnpm exec expo export --platform ios --platform android
```

React Doctor corre sin telemetría. Las pruebas cubren saldos, estados, filtros y búsqueda, clientes, validación de formularios, transiciones del negocio, guardado diferido, consulta de enlaces, el resumen y la regla de no usar comentarios. La app se abrió en el simulador de iOS para inspeccionar pestañas, listas, detalle y formularios. La vibración, el teclado y el rendimiento de las animaciones deben verificarse también en un dispositivo físico y una compilación de producción.
