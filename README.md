# techo-web

Portal de Techo, una plataforma de arriendos para estudiantes, para inquilinos, propietarios y técnicos. Es una aplicación de una sola página (React, Vite y TypeScript) que sirve nginx sin privilegios en el puerto 4101.

> Proyecto académico, no es un canal oficial de la Universidad Distrital. Los datos que ves son de prueba.

| Pantalla | Inquilinos | Propietarios | Técnicos |
| --- | --- | --- | --- |
| Resumen | saldo, cuentas, solicitudes y contratos | cuentas, solicitudes y contratos | solicitudes asignadas |
| Contratos y cuentas | los propios | los propios | no |
| Pago simulado | sí | no | no |
| Recibo | sí | sí | no |
| Mantenimiento | crea con fotos, sigue y cancela | consulta | inicia y cierra con evidencia |
| Vincular Telegram | sí | sí | sí |

El menú sale de los grupos que devuelve `GET /session`. Quien autoriza de verdad es `portal-api`: el menú solo evita ofrecer lo que no se puede usar.

## Cómo se corre

La marca y las fuentes no están en este repo. Entran por el contexto de construcción `brand`, que apunta a una copia de [ud-manual-marca](https://github.com/Juferoga/ud-manual-marca). Dentro del workspace `techo` es el submódulo `.ud-manual-marca`.

```sh
docker build --build-context brand=../../.ud-manual-marca -t techo/web:dev .
docker run --rm -p 127.0.0.1:4101:4101 --env-file .env.example techo/web:dev
```

| Variable | Para qué |
| --- | --- |
| `PORT` | puerto en el que escucha nginx; por defecto 4101 |
| `S3_PUBLIC_ENDPOINT` | origen de las URL prefirmadas, solo esquema, equipo y puerto. La política de seguridad de contenido lo permite para subir y ver fotos. Vacío, el navegador bloquea las fotos |

La aplicación llama a `/api/*` en su mismo origen. Este contenedor no atiende esa ruta (responde 404): la puerta de entrada debe enviarla a `portal-api` sin el prefijo `/api` y poner la identidad. En el entorno local lo hace Caddy, de `techo-dev`, en `https://portal.techo.localhost:8443`. El almacenamiento debe permitir por CORS el método `PUT` desde el origen del portal.

`GET /health` responde 200 con `{"status":"UP"}`.

## Cómo se prueba

```sh
docker build --build-context brand=../../.ud-manual-marca --target test .
```

Comprueba los tipos y corre Vitest con un doble de `portal-api` y del almacenamiento que sigue el contrato (`tests/support`). La construcción falla si la cobertura baja de 80 %.

Para regenerar `package-lock.json` después de cambiar `package.json`:

```sh
docker build --target lockfile --output type=local,dest=. .
```

## Comportamientos que conviene saber

- Pago: cada intento lleva un `Idempotency-Key` aleatorio. Si no se sabe el resultado (sin conexión, tiempo agotado, 401, 409, 429 o un error 5xx), reintentar con el mismo valor, medio de pago y saldo reutiliza la llave, también al recargar la pestaña. La llave se descarta tras un pago confirmado o un rechazo 400, 403, 404 o 422.
- Fotos: se pide la URL a `portal-api`, el navegador sube el archivo directo al almacenamiento sin cookies ni cabeceras propias, y después se confirma.
- Recibo: mientras está en preparación se vuelve a consultar cada 3 segundos, hasta 10 veces.

## Licencia

Este repo se distribuye bajo la GNU General Public License versión 2, sin versiones posteriores (SPDX `GPL-2.0-only`). El texto completo está en [LICENSE](LICENSE).

La licencia no cubre lo que no es nuestro, que no está versionado aquí pero sí queda dentro de la imagen construida:

- El material de la Universidad Distrital, incluida la marca U. Distrital del kit calcado (`marca-digital/`). Su uso se rige por las normas de la Universidad.
- Las fuentes Montserrat y Lato, bajo la SIL Open Font License. La imagen incluye sus textos junto a las fuentes: `OFL-Montserrat.txt` y `OFL-Lato.txt`, en la carpeta `fonts` del sitio.

Las bibliotecas de npm y la imagen base conservan sus propias licencias.

## Aviso académico

Proyecto académico, no es un canal oficial de la Universidad Distrital. Los datos son falsos y los pagos son simulados: no se mueve dinero. El aviso aparece al pie de todas las pantallas.
