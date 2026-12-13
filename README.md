# VYRA

Demo de una tienda chilena de audífonos premium. Los ocho productos, sus prestaciones, los precios en CLP y la marca son ficticios. Los pedidos se registran con un alias de prueba, descuentan stock y no generan pagos, correos ni despachos.

## Probar en local

Usa Node 22.13 o superior con npm. El contenedor usa Node 24. El controlador integrado `node:sqlite` puede emitir una advertencia experimental en Node 22.

```bash
npm ci
node -e "require('node:fs').writeFileSync('.env','ADMIN_PASSWORD='+require('node:crypto').randomBytes(24).toString('base64url')+'\n',{flag:'wx'})"
npm run dev
```

El comando de generación protege un archivo existente de sobrescritura. Si ya existe `.env`, usa su valor de `ADMIN_PASSWORD`. Abre [la tienda](http://127.0.0.1:3000) o [el panel](http://127.0.0.1:3000/admin). La compilación se ejecuta al iniciar. Tras editar el cliente puedes ejecutar `npm run build` y recargar la página. Reinicia el proceso si cambias el servidor.

## Qué probar

1. Busca un modelo, filtra por formato, revisa las ofertas o guarda un favorito. La bolsa y los favoritos se guardan en el navegador.
2. Agrega dos unidades y confirma con un alias ficticio. El servidor verifica la disponibilidad y los precios al confirmar.
3. Entra a `/admin` con la contraseña. Si el panel ya estaba abierto, usa el botón de actualización. Busca el pedido, pásalo a preparación y cancélalo para comprobar la devolución al inventario. Un pedido entregado o cancelado ya está cerrado.
4. Crea o edita productos. Para una oferta indica un precio anterior mayor que el actual. Usa cero para quitar el descuento. Puedes subir una imagen de hasta 5 MB en JPG, PNG o WebP.
5. Marca los modelos que quieras destacar o etiquetar como nuevos. El icono del ojo oculta productos y conserva su historial. El filtro de stock bajo incluye productos visibles con tres unidades o menos.

La campaña fotográfica del carrusel está ligada a los tres primeros modelos. Si se ocultan, se reemplaza su foto o se alarga demasiado el texto para la portada, salen del carrusel. El resto del catálogo sigue disponible.

## Despliegue previsto en Coolify

Configura una aplicación desde la rama `main` con el Dockerfile de la raíz. Sirve la tienda y la API en el mismo origen.

| Parámetro | Valor |
| --- | --- |
| Puerto interno | `3000` |
| Health check | `GET /health` |
| Dominio y variable de ejecución `PUBLIC_URL` | Mismo origen HTTPS, por ejemplo `https://vyra.baselogic.cl` si se habilita ese subdominio |
| Variable secreta de ejecución `ADMIN_PASSWORD` | Contraseña aleatoria propia del entorno, mínimo 16 caracteres |
| Volumen persistente | Volumen Docker con nombre montado en `/app/data` |
| Réplicas | Una |

El dominio del ejemplo no se configura automáticamente. Debe apuntar al VPS y contar con HTTPS. Evita incluir credenciales en la compilación o subir `.env`. El proceso del contenedor corre con el usuario `node`. Si usas un directorio del host, debe permitir escritura a ese usuario.

En el primer inicio se crea `vyra.db` con el catálogo de ejemplo. El volumen contiene también las imágenes cargadas en `uploads/`. Respalda todo el volumen con la aplicación detenida antes de cambios importantes. Sin volumen se perderán los pedidos y los cambios al reemplazar el contenedor. Las sesiones de administración se mantienen en memoria, duran hasta ocho horas y terminan al reiniciar. La demo está pensada para una sola cuenta de administración.

Después de desplegar, verifica `/health`, prueba el ingreso en `/admin`, realiza una compra de prueba y comprueba el stock después de un reinicio. Al cancelar la compra se recuperan las unidades.

## Pruebas

```bash
npm test
npm run test:browser
docker build -t vyra-shop:demo .
```

La prueba de navegador usa Chrome instalado y un servidor aislado en el puerto 39373 con una base temporal. Genera capturas locales en `tmp/`. Para usar Edge define `CHROME_CHANNEL=msedge`.

## Implementación

React y Vite para la interfaz, Express y SQLite para el servidor. El inventario y los cambios de estado usan transacciones. Las fotos se sirven localmente desde [public/photos](public/photos) y las instrucciones de generación se conservan en [fotografía](docs/fotografia.md).
