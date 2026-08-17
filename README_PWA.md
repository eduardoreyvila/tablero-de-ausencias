# Tablero de Ausencias — PWA

Esta versión convierte la aplicación web en una Progressive Web App (PWA).

## Archivos nuevos
- manifest.webmanifest — identifica la aplicación para Android/Chrome.
- service-worker.js — permite cargar la aplicación desde caché y usarla con conectividad intermitente.
- icons/ — iconos de la aplicación.

## Probar en PC
En VS Code, usar Live Server sobre `tablero-ausencias.html`.

IMPORTANTE: el Service Worker no funciona abriendo el HTML con `file://`.
Debe ejecutarse mediante HTTP/HTTPS, por ejemplo con Live Server.

## Probar en Android en la misma Wi-Fi
1. Iniciar Live Server en la PC.
2. Configurar Live Server para escuchar en `0.0.0.0`.
3. Obtener la IPv4 de la PC con `ipconfig`.
4. En Android abrir:
   http://IP-DE-LA-PC:5500/tablero-ausencias.html

Ejemplo:
   http://192.168.1.25:5500/tablero-ausencias.html

Para que Chrome permita instalarla como PWA de forma fiable, lo ideal es
publicarla mediante HTTPS.

## Instalar en Android
Una vez publicada en HTTPS:
1. Abrir la URL en Chrome Android.
2. Chrome debería mostrar "Instalar aplicación" o "Agregar a pantalla de inicio".
3. Elegir "Instalar".
4. Aparecerá el icono "Ausencias" en la pantalla de inicio.

## Importante sobre los datos
Esta versión sigue usando localStorage. La PWA NO sincroniza datos entre
dispositivos. Para que PC, Android y iPhone compartan las mismas ausencias,
el próximo paso es agregar un backend/API y una base de datos.
