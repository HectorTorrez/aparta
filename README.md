# Aparta

App en español para ventas por apartados, construida con React Native, Expo y Expo Router.

## Ejecutar

```sh
npm install
npm run ios
```

`npm run ios` arranca Metro y abre Expo Go en un simulador de iOS. También puedes usar `npm start` para escanear el QR en un teléfono, `npm run android` o `npm run web`.

## Pantallas

- **Resumen:** saldo por cobrar, cobros del día, apartados listos, próximas entregas y últimos abonos.
- **Apartados:** lista virtualizada con búsqueda, filtros y saldo individual. Abre el detalle para registrar abonos, compartir y confirmar una entrega.
- **Productos:** catálogo con fotos, categorías y precios; crea un apartado tocando un producto.
- **Clientes:** directorio de clientes y sus saldos.

La app usa pestañas nativas en iOS y Android. Los detalles usan navegación de stack con gesto de regreso; los formularios se presentan como modales nativos y la ayuda como una hoja en iOS. Las entradas se ajustan al teclado. Los controles tienen respuesta al pulsar y las acciones guardadas tienen feedback háptico cuando el dispositivo lo permite. Las pestañas cambian sin animaciones personalizadas y el movimiento reducido se respeta.

## Organización

- `app/`: rutas y layouts de Expo Router; cada pestaña conserva su navegación.
- `src/screens/`: pantallas de consulta y resumen.
- `src/features/`: apartados, productos y perfil, con sus formularios.
- `src/components/`: controles compartidos, contenedores nativos y avisos.
- `src/state/`: estado del negocio y carga/guardado.
- `src/domain/`: cálculos del resumen y formato/validación de enlaces.
- `src/services/`: almacenamiento, haptics y compartir por las APIs de la plataforma.

## Datos y enlaces

Esta versión usa un perfil local y datos de ejemplo. AsyncStorage guarda los datos en el dispositivo o navegador actual. No hay autenticación, servidor ni sincronización entre dispositivos. Borrar los datos de la app elimina sus registros.

El enlace del cliente incluye una copia de su apartado en el fragmento de la URL. No se actualiza automáticamente: genera otro después de un abono. Cualquier persona con el enlace puede consultar los datos incluidos. No es un comprobante verificable.

Para compartir enlaces desde iOS o Android, publica la versión web y configura `EXPO_PUBLIC_CLIENT_URL` con su URL raíz. Si no está configurada, la hoja nativa comparte el saldo como texto. En web, un enlace de localhost solo funciona en el mismo equipo. La URL de consulta se genera desde la raíz para que siempre abra la vista del cliente.

## Validación

```sh
npm run typecheck
npm test
npm run doctor
npm run build
npx expo export --platform ios --platform android
```

React Doctor corre sin telemetría. Las pruebas cubren saldos, estados, consulta de enlaces, cobros del día y prioridades del resumen. La app se abrió en el simulador de iOS para inspeccionar pestañas, listas, detalle y formularios. La vibración, el teclado y el rendimiento de las animaciones deben verificarse también en un dispositivo físico y una compilación de producción.
