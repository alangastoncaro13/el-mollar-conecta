# El Mollar Conecta

Plataforma digital comunitaria para los vecinos del barrio El Mollar, en Cerrillos, Salta, Argentina. Busca facilitar la colaboración entre vecinos, resolver necesidades cotidianas y dar visibilidad a los emprendimientos locales. Es gratuita y sin comisiones.

El nombre es provisional y el proyecto se desarrolla por etapas. Ya funcionan con datos reales las cuentas, Viajes compartidos, Ayuda vecinal, Clasificados, Actividades, el directorio de emprendimientos, los mensajes privados, las notificaciones y el panel de administración. **Todavía no está abierto al público:** el registro está cerrado y solo se suma quien recibe una invitación de la administración.

Qué funciona hoy y qué falta: [Estado del proyecto](docs/PROJECT_STATUS.md).

## Estructura

```
index.html                      Pantalla principal: buscador, comunicados y lo último
explorar.html                   Buscador de publicaciones y emprendimientos, y todas las categorías
mi-actividad.html               Solicitudes enviadas y recibidas, y participaciones
emprendimientos.html            Directorio con buscador y filtros
emprendimiento.html             Ficha de un emprendimiento (?id=...)
publicar-emprendimiento.html    Sumar un emprendimiento o cambiar uno propio
viajes.html                     Viajes compartidos
ayuda.html                      Ayuda vecinal
clasificados.html               Clasificados
actividades.html                Actividades y experiencias
publicaciones.html              Mis publicaciones, de todos los módulos
mensajes.html                   Conversaciones privadas
notificaciones.html             Notificaciones y preferencias de avisos
admin.html                      Panel de administración y moderación
cuenta.html                     Ingreso, registro y recuperación de contraseña
perfil.html                     Mi perfil, panel personal, privacidad y seguridad
terminos.html                   Términos y condiciones
privacidad.html                 Política de privacidad
guia.html                       Guía breve de uso
contacto.html                   Consultas a la administración y sus respuestas
instalar.html                   Cómo instalarla en Android, iPhone y computadora
sin-conexion.html, 404.html     Avisos de falta de conexión y de página inexistente

manifest.webmanifest            Nombre, iconos y colores de la aplicación instalada
sw.js                           Guarda los archivos públicos del sitio y muestra el aviso sin conexión
sitemap.xml                     Páginas públicas, para los buscadores
assets/                         Logo, iconos, tipografía, fotos ilustrativas e imagen para compartir

css/                            variables, base, componentes y uno por módulo

js/aplicacion.js                Instalación, versiones nuevas y falta de conexión
js/externo/                     supabase-js, sin cambios
js/config.js                    Conexión con Supabase (solo datos públicos)
js/conexion.js                  Único cliente de Supabase
js/sesion.js                    Si hay una sesión, para la interfaz
js/acceso.js                    Pide una cuenta en las acciones que la necesitan
js/comunidad.js                 Fechas, controles y piezas de todos los módulos
js/publicaciones.js             Leer, publicar, responder e imágenes, para los cuatro módulos
js/coordinacion.js              Escribir en privado, reportar, compartir, archivar y eliminar
js/viajes-*.js                  datos, logica, repositorio, componentes, formularios y pagina
js/ayuda-*.js                   Mismas partes que en los viajes
js/clasificados-*.js            Mismas partes que en los viajes
js/actividades-*.js             Mismas partes que en los viajes
js/resultados.js                Tarjeta de una publicación, en el inicio y en Explorar
js/directorio.js                Búsqueda y filtros del directorio
js/emprendimientos.js           Respaldo del directorio, si la base no responde
js/pagina-*.js                  Arman las demás páginas
js/admin-*.js                   Panel de administración
js/cuenta-*.js, js/perfil-*.js  Cuenta y Mi perfil
js/data.js                      Herramientas y menú (contenido editable)
js/demo.js                      Ejemplos inventados, solo para la demostración
js/icons.js                     Iconos de Lucide que usa el sitio

supabase/migrations/            Migraciones SQL, en orden
supabase/functions/             Función que crea la cuenta de quien recibió una invitación
supabase/config.jsonc           Configuración de la copia local
supabase/pruebas/               Pruebas de permisos y de pedidos simultáneos
pruebas/                        Pruebas integrales: un comando corre todas
docs/                           Documentación
CLAUDE.md                       Contexto, reglas y convenciones para desarrollar
```

## Documentación

- [Estado del proyecto](docs/PROJECT_STATUS.md): qué funciona, qué falta y problemas abiertos.
- [Hoja de ruta](docs/ROADMAP.md): etapas y prioridades.
- [Arquitectura](docs/ARCHITECTURE.md): cómo está armado el sitio.
- [Seguridad](docs/SECURITY.md): reglas, correcciones y qué revisar antes de publicar.
- [Base de datos](docs/base-de-datos.md): diagrama, tablas, permisos y migraciones.
- [Cuentas y seguridad](docs/cuentas-y-seguridad.md): roles, claves y configuración de Supabase.
- [Guía de administración](docs/administracion.md): cómo usar el panel.
- [Pruebas](docs/pruebas.md): qué se probó y con qué resultado.
- [Costos y límites](docs/costos.md): plan gratuito y costos posibles.
- [Prueba piloto](docs/piloto.md): cómo hacerla, con quiénes y qué mirar.

## Comunidad y comercio

Las herramientas comunitarias son gratuitas, voluntarias y sin comisiones. Los emprendimientos venden por su cuenta y todos se publican con las mismas condiciones: el sitio los ordena alfabéticamente, sin prioridad para ninguno.

## Cuentas

Mirar el sitio es libre. Publicar, coordinar, contactar, reportar y guardar piden una cuenta. Las cuentas y contraseñas las administra Supabase Auth, y los permisos se controlan en la base de datos.

En `js/config.js` va solo la clave pública. La clave secreta y la `service_role` nunca se suben al repositorio.

## Emprendimientos

La administración puede preparar la ficha de alguien e invitarlo: se publica cuando esa persona la autoriza. Ver la [Guía de administración](docs/administracion.md#sumar-a-alguien-con-una-invitación).

Los envía su responsable desde **Sumar mi emprendimiento** y se publican cuando la administración los aprueba. Las fichas y las categorías se cambian desde el panel. `js/emprendimientos.js` es solo un respaldo para cuando la base no responde: conviene copiar ahí los cambios importantes.

## Módulos de la comunidad

- **Viajes compartidos.** Los lugares se descuentan cuando quien publicó acepta. Los gastos compartidos no están habilitados.
- **Ayuda vecinal.** Es voluntaria y sin pagos. Los servicios comerciales van en el directorio.
- **Clasificados.** El sitio no cobra, no procesa pagos y no interviene en las operaciones. Los precios solo se comparan dentro de una misma moneda.
- **Actividades.** Las aranceladas y las de emprendimientos se muestran siempre como comerciales. El sitio no organiza actividades de otras personas.

Las localidades, categorías y estados están en `js/*-datos.js`. Una categoría nueva hay que sumarla también en la base, con una migración.

### Demostración

`viajes.html?demo`, `ayuda.html?demo`, `clasificados.html?demo` y `actividades.html?demo` muestran ejemplos inventados, con un cartel que lo aclara. No guardan ni envían nada. Fuera de esas direcciones el sitio solo muestra publicaciones reales.

## Agregar una herramienta

Abrí `js/data.js`, copiá un bloque de la lista y cambiá sus datos. Con `enlace: null` aparece como "Pronto". Hoy ninguna está así.

## Fotos

La foto de un emprendimiento la sube su responsable. Las del sitio van en `assets/fotos`, y la de la portada se cambia en `index.html`, donde un comentario explica cómo.

Para la portada alcanza con una foto apaisada de unos 1600 píxeles de ancho, en WebP o JPG, de menos de 200 KB. La imagen que aparece al compartir el sitio por WhatsApp es `assets/compartir.jpg`, de 1200 por 630.

La portada y las imágenes de Envíos El Mollar y Soluciones Tecnológicas (`barrio`, `paquete` y `cultivo`) son **generadas con inteligencia artificial**. Salen de los diseños que aportó la persona responsable. No muestran el barrio ni trabajos reales, y el sitio lo aclara. Cuando un emprendimiento sube una foto propia, reemplaza a la ilustrativa.

La foto de Viajes compartidos también es ilustrativa: es de [Alfred Schrock](https://unsplash.com/photos/UiKWDzkMV_o), con la misma licencia. Se cambia en `viajes.html`.

Las de Actividades y las de los ejemplos de Clasificados también son ilustrativas y tienen la misma licencia. El autor de cada una figura en la página.

## Trabajar en tu computadora

No hay nada que compilar ni dependencias que instalar. Hace falta [Git](https://git-scm.com) y cualquier servidor de archivos, por ejemplo el de [Python](https://www.python.org).

```
git clone https://github.com/alangastoncaro13/el-mollar-conecta.git
cd el-mollar-conecta
python -m http.server 8000
```

Después abrí `http://localhost:8000`. Para mirar la portada también alcanza con abrir `index.html`.

**Esa copia usa la base real**, la que indica `js/config.js`. Para probar sin guardar nada, usá las páginas con `?demo`. Con `url` y `clave` vacías, el sitio funciona sin cuentas.

### Copia local completa

Para cambiar la base o correr las pruebas hace falta una copia propia de Supabase. Se necesitan [Docker](https://www.docker.com), Node 22 y `psql`:

```
cd pruebas
npm install
npx playwright install chromium
npm test
```

El primer `npm test` descarga Supabase y tarda varios minutos. Después levanta la copia, aplica las migraciones y corre las [pruebas](docs/pruebas.md#repetirlas). Para usar el sitio con esa base, sin tocar `js/config.js`:

```
npm run sitio
```

Queda en `http://127.0.0.1:8000`, y los correos que enviaría se leen en `http://127.0.0.1:54324`. `npx supabase stop` la apaga.

## Publicación

El sitio se publica con GitHub Pages desde la rama `main`: lo que se sube ahí queda publicado en unos minutos.

## Después de cambiar un archivo del sitio

```
node pruebas/version.mjs
```

Actualiza en `sw.js` la lista de archivos que guarda la aplicación. Sin eso, quienes la tienen instalada siguen viendo la versión anterior. `npm test` avisa si quedó vieja.

## Recursos externos

Tipografía [Manrope](https://github.com/sharanda/manrope) (licencia OFL), fotos ilustrativas desde Unsplash e iconos de [Lucide](https://lucide.dev) (licencia ISC). [supabase-js](https://github.com/supabase/supabase-js) (licencia MIT) está en `js/externo`, en la versión 2.121.0. La tipografía y supabase-js se sirven desde este mismo sitio: al abrirlo, lo único que viene de afuera son las fotos de Unsplash y los datos de Supabase.
