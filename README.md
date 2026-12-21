# El Mollar Conecta

Plataforma digital comunitaria para los vecinos del barrio El Mollar, en Cerrillos, Salta, Argentina. Busca facilitar la colaboración entre vecinos, resolver necesidades cotidianas y dar visibilidad a los emprendimientos locales. Es gratuita y sin comisiones.

El nombre es provisional y el proyecto se desarrolla por etapas. Por ahora está la interfaz principal. Lo que todavía no funciona se muestra como "Pronto".

## Estructura

```
index.html           Estructura de la pantalla principal
css/variables.css    Colores, tipografía y medidas globales
css/styles.css       Base y distribución de la página
css/components.css   Tarjetas, botones, encabezado y navegación
js/data.js           Herramientas, emprendimientos y menú (contenido editable)
js/icons.js          Iconos de Lucide que usa el sitio
js/components.js     Componentes reutilizables
js/main.js           Arma la pantalla
assets/logo.svg      Logo provisional
assets/favicon.svg   Icono de la pestaña del navegador
```

## Agregar una herramienta o un emprendimiento

Abrí `js/data.js`, copiá un bloque de la lista y cambiá sus datos. Con `enlace: null` aparece como "Pronto".

## Fotos

Guardá las fotos propias en `assets/fotos`. La de cada emprendimiento se indica en `foto`, en `js/data.js`. La de la portada se cambia en `index.html`.

La portada actual es ilustrativa y no muestra el barrio: es una [foto de thomas henke](https://unsplash.com/photos/-ZDjf8Dg1po), de uso gratuito según la [licencia de Unsplash](https://unsplash.com/license).

## Ver la página en tu computadora

Abrí `index.html` con cualquier navegador. No hace falta instalar nada.

## Publicación

El sitio se publica con GitHub Pages desde la rama `main`.

## Recursos externos

Tipografías [Inter](https://rsms.me/inter/) y [Source Serif 4](https://github.com/adobe-fonts/source-serif) desde Google Fonts (licencia OFL), foto de portada desde Unsplash e iconos de [Lucide](https://lucide.dev) (licencia ISC).
