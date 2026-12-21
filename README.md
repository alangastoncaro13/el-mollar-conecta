# El Mollar Conecta

Plataforma digital comunitaria para los vecinos del barrio El Mollar, en Cerrillos, Salta, Argentina. Busca facilitar la colaboración entre vecinos, resolver necesidades cotidianas y dar visibilidad a los emprendimientos locales. Es gratuita y sin comisiones.

El nombre es provisional y el proyecto se desarrolla por etapas. Por ahora está la interfaz principal. Lo que todavía no funciona se muestra como "Próximamente".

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
```

## Agregar una herramienta o un emprendimiento

Abrí `js/data.js`, copiá un bloque de la lista y cambiá sus datos. Con `enlace: null` aparece como "Próximamente".

## Ver la página en tu computadora

Abrí `index.html` con cualquier navegador. No hace falta instalar nada.

## Publicación

El sitio se publica con GitHub Pages desde la rama `main`.

## Recursos externos

Tipografía [Inter](https://rsms.me/inter/) desde Google Fonts (licencia OFL) e iconos de [Lucide](https://lucide.dev) (licencia ISC).
