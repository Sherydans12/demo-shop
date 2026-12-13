# VYRA

VYRA es una tienda chilena ficticia de audífonos premium. El catálogo presenta 16 modelos de Apple, Beats, JBL y Sony con precios en CLP e inventario simulados. Los pedidos se registran con un alias de prueba, descuentan stock y no generan pagos, correos ni despachos.

## Probar en local

Usa Node 22.13 o superior con npm. El contenedor usa Node 24. El controlador integrado `node:sqlite` puede emitir una advertencia experimental en Node 22.

```bash
npm ci
node -e "require('node:fs').writeFileSync('.env','ADMIN_PASSWORD='+require('node:crypto').randomBytes(24).toString('base64url')+'\n',{flag:'wx'})"
npm run dev
```

El comando de generación protege un archivo existente de sobrescritura. Si ya existe `.env`, usa su valor de `ADMIN_PASSWORD`. Abre [la tienda](http://127.0.0.1:3000) o [el panel](http://127.0.0.1:3000/admin). La compilación se ejecuta al iniciar. Tras editar el cliente puedes ejecutar `npm run build` y recargar la página. Reinicia el proceso si cambias el servidor.

## Qué probar

1. Busca una marca o modelo, filtra por formato, revisa las ofertas o guarda un favorito. Abre la vista rápida y entra en **Ver detalles** para compartir la ficha, ampliar fotos y comparar productos relacionados. La bolsa y los favoritos se guardan en el navegador.
2. Agrega dos unidades y confirma con un alias ficticio. El servidor verifica la disponibilidad y los precios al confirmar.
3. Entra a `/admin` con la contraseña. Si el panel ya estaba abierto, usa el botón de actualización. Busca el pedido, pásalo a preparación y cancélalo para comprobar la devolución al inventario. Un pedido entregado o cancelado ya está cerrado.
4. En **Productos**, selecciona el nombre de un modelo para ver su tarjeta, las secciones donde aparece y su ficha con galería. Pulsa el precio o las unidades para cambiarlos directamente. El filtro **Stock bajo** incluye de una a tres unidades. **Agotados** reúne los modelos sin stock. Ambos incluyen productos ocultos. **Exportar CSV** descarga las filas filtradas en el orden elegido.
5. Usa el lápiz para editar la ficha completa. La vista previa refleja el borrador antes de guardar. Puedes subir hasta seis fotos JPG, PNG o WebP de 5 MB cada una y marcar la portada con la estrella. Para ofrecer un descuento, indica un precio anterior mayor que el actual. Para quitarlo, deja ese campo vacío o en cero. La etiqueta de agotado tiene prioridad sobre la oferta y esta sobre la de producto nuevo.
6. En **Portada**, revisa el carrusel y usa la estrella para destacar modelos. Los cambios de esta pestaña y del botón de visibilidad en el inventario se guardan de inmediato. Ocultar un producto conserva su historial.

El carrusel presenta Sony WH-1000XM5, Apple AirPods Pro 3, JBL Tune 770NC y Beats Studio Pro. Cambia cada siete segundos, permite pausar y respeta el movimiento reducido. Los logos filtran el catálogo y la tecla `/` abre la búsqueda. Si cambias su portada u ocultas el modelo, se retira la diapositiva. La sección de destacados se gestiona por separado.

Al abrir una base anterior a la versión multimarca, la tienda archiva los ocho modelos de ejemplo que conservan nombre y foto originales. Los pedidos y las referencias originales se mantienen para permitir cancelaciones. Los productos personalizados siguen disponibles para completar su marca desde el panel. La migración se ejecuta una única vez.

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

React y Vite para la interfaz, Express y SQLite para el servidor. El inventario y los cambios de estado usan transacciones. Las fotos del catálogo se sirven localmente desde [public/audio](public/audio). Consulta [las fuentes fotográficas](docs/catalogo.md) antes de publicar y reemplaza las imágenes que no cuenten con autorización de uso.
