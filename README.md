# Frontera EV

Aplicación web instalable (PWA) y puente de servidor para **Opel Frontera Eléctrico GS**.

## 1. Conectar con tu Opel real

La API privada de Stellantis no permite iniciar sesión directamente desde el navegador sin credenciales registradas. El servidor (`server.ts`) incluye dos rutas seguras en `/api/vehicle/*`:

1. **Opción recomendada (particular):** levanta tu propia instancia de `psa_car_controller` (por ejemplo en Docker o Raspberry Pi) y configura estas variables de entorno en el servidor (ver `.env.example`):
   - `PSA_CONTROLLER_URL`
   - `PSA_CONTROLLER_API_KEY` (opcional)
   - `STELLANTIS_VIN` (opcional si tienes más de un vehículo)
2. **Opción oficial (partner/developer Stellantis):**
   - `STELLANTIS_API_BASE_URL`
   - `STELLANTIS_ACCESS_TOKEN`
   - `STELLANTIS_VIN`

Cuando cualquiera de esas opciones esté configurada, pulsa **Sincronizar** y la app pasará automáticamente a leer telemetría real y enviar comandos por el servidor.

## 2. Instalar en Android / Obtener el APK

- **Instalación directa (más rápida):** abre la app publicada en Chrome para Android y pulsa **Instalar app** (funciona a pantalla completa, sin barra de navegador, offline y con notificaciones push).
- **Compilar APK real con GitHub Actions:** sube este proyecto a GitHub y ejecuta el flujo `.github/workflows/build-apk.yml` para descargar `FronteraEV-Android-APK` (`app-debug.apk`).
- **Compilar APK en local:** requiere Node 22, Java 17 y Android Studio (`npm run build && npm i -D @capacitor/core @capacitor/cli @capacitor/android && npx cap add android && cd android && ./gradlew assembleDebug`).
