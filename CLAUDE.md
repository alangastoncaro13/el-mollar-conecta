# El Mollar Conecta: contexto para trabajar en este repositorio

Plataforma digital comunitaria, gratuita y sin comisiones, para los vecinos de El Mollar (Cerrillos, Salta, Argentina). Reúne viajes compartidos, ayuda vecinal, clasificados, actividades y un directorio de emprendimientos locales. El nombre es provisional. Todavía no está abierta al público.

Página: https://alangastoncaro13.github.io/el-mollar-conecta/

## Antes de empezar

Leé en este orden, y no des por terminado un módulo porque la pantalla se vea bien:

1. [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md): qué funciona de verdad, qué falta y qué está mal.
2. [docs/ROADMAP.md](docs/ROADMAP.md): qué sigue y en qué orden.
3. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y [docs/SECURITY.md](docs/SECURITY.md), según lo que vayas a tocar.

## Cómo se trabaja

El proyecto avanza por etapas chicas que pide la persona responsable. En cada una:

1. revisar el estado actual;
2. definir los cambios;
3. implementar solo lo pedido;
4. probar;
5. corregir;
6. actualizar la documentación;
7. hacer commits descriptivos, en español;
8. publicar cuando esté verificado **y autorizado**;
9. detenerse y esperar instrucciones.

`main` se publica sola en GitHub Pages: **hacer push a `main` es publicar.**

## Restricciones

- No reconstruir lo que ya funciona, ni cambiar la identidad visual, ni sumar dependencias o funciones que no se pidieron.
- No sobrescribir trabajo pendiente ni borrar archivos sin justificación.
- No contratar ni activar servicios pagos. Hoy el costo es cero.
- No subir claves privadas, contraseñas, copias de la base ni datos personales. El repositorio es público. En `js/config.js` va solo la clave publicable.
- No detallar fallas de seguridad sin corregir en archivos, commits ni issues.
- No usar la cuenta real de la persona responsable para probar, ni crear cuentas falsas en el proyecto publicado.
- No tocar otros repositorios ni otros proyectos de Supabase. La página de Drugstore El Mollar es externa: solo se enlaza.
- No desarrollar todavía las páginas de Envíos El Mollar ni de Soluciones Tecnológicas. Cada una va a tener su propio repositorio.
- No publicar otras páginas bajo `alangastoncaro13.github.io`: podrían leer la sesión de este sitio.
- No inventar emprendimientos, reseñas ni publicaciones. Los ejemplos van solo en `js/demo.js` y se ven con `?demo`.
- No presentar a nadie como verificado por tener el correo confirmado, ni un comunicado como aviso oficial.
- Compartir gastos en Viajes sigue deshabilitado hasta verificar la normativa y los seguros.
- Ningún emprendimiento tiene prioridad, tampoco los de la persona responsable.

## Convenciones

- HTML, CSS y JavaScript sin framework, sin npm y sin compilación. Los archivos se sirven como están. La única carpeta con npm es `pruebas/`, que no forma parte del sitio.
- Nombres, comentarios, textos y commits en español. La interfaz usa voseo y frases cortas.
- Scripts clásicos con `defer`, en el orden en que se necesitan. Las funciones son globales: los nombres no se pueden repetir entre scripts de una misma página.
- Un módulo se reparte en `datos`, `logica`, `repositorio`, `componentes`, `formulario(s)` y `pagina`. Las reglas (`logica`) no tocan la página, y solo el repositorio habla con la base.
- Los componentes devuelven HTML como texto. **Todo dato que venga de una persona pasa por `texto()`.**
- Colores, tipografías y medidas salen de `css/variables.css`. Se diseña primero para celular.
- Sin estilos ni scripts dentro del HTML: la política de contenido (CSP) los bloquea.
- Un icono nuevo se agrega a `js/icons.js`, desde Lucide.
- Después de cambiar cualquier archivo del sitio, `node pruebas/version.mjs` y subir `sw.js` en el mismo commit. Sin eso, la aplicación instalada no se actualiza.
- El service worker guarda solo archivos públicos. Nunca respuestas de Supabase, mensajes, sesiones ni fotos de personas, y no se deja nada en cola para enviar después.
- Una página nueva copia el encabezado de una existente: CSP, manifiesto e iconos. Si es privada lleva `noindex`; si es pública, los datos para compartir y una línea en `sitemap.xml`.

## Base de datos

- La interfaz acompaña; **quien decide es la base**. Toda regla de permisos o de límites se controla en SQL.
- Una migración aplicada no se edita. Un cambio va en un archivo nuevo de `supabase/migrations`, se prueba en una copia local y después se aplica.
- Tabla nueva: RLS activado y cerrada, salvo que haga falta. Función nueva: `security definer` con `set search_path = ''`, comprobación de quién la llama y permiso de ejecución explícito.
- Cada regla nueva suma su caso en `supabase/pruebas/seguridad.sql`.
- Lo que necesita la clave secreta va en `supabase/functions`, sin dependencias. La clave la pone Supabase: nunca se escribe.
- Nada destructivo sobre datos reales sin autorización.

## Probar

Cómo levantar el sitio y la base local está en el [README](README.md#trabajar-en-tu-computadora). Lo mínimo antes de publicar:

- `npm test` en `pruebas/`: levanta una copia local con Docker y corre todo (sintaxis, `seguridad.sql`, `simultaneas.sh` y los recorridos en el navegador);
- mirar en el navegador las páginas tocadas, en celular y en computadora.

Una función nueva suma su recorrido en `pruebas/recorridos`. Las pruebas nunca apuntan al proyecto publicado.

## Identidad visual

Definitiva desde el 25 de diciembre de 2026, en [docs/DISENO.md](docs/DISENO.md). Luminosa, minimalista y cercana: fondo `#f7f7f2`, tarjetas `#ffffff`, verde suave `#e3e9dc`, verde principal `#52745b` y texto `#263d32`. Manrope para todo. Menú lateral en computadoras y barra inferior en celulares. Las herramientas comunitarias van siempre antes que los emprendimientos. Una foto ilustrativa o generada nunca se presenta como si fuera del barrio o de un trabajo real.

## Documentación

Cada tema tiene un solo lugar. Actualizalo en la misma etapa en que cambia:

| Archivo | Tema |
| --- | --- |
| `README.md` | Presentación, instalación y contenido editable |
| `docs/PROJECT_STATUS.md` | Estado real y problemas abiertos |
| `docs/ROADMAP.md` | Etapas, prioridades y pendientes |
| `docs/ARCHITECTURE.md` | Cómo está armado el sitio |
| `docs/SECURITY.md` | Reglas de seguridad, correcciones y límites conocidos |
| `docs/base-de-datos.md` | Tablas, permisos y migraciones |
| `docs/cuentas-y-seguridad.md` | Cuentas, roles y configuración de Supabase |
| `docs/administracion.md` | Uso del panel |
| `docs/pruebas.md` | Qué se probó y con qué resultado |
| `docs/DISENO.md` | Identidad visual: colores, tipografía, navegación, componentes e imágenes |
| `docs/costos.md` | Límites del plan gratuito y costos posibles |
| `docs/piloto.md` | Cómo hacer la prueba piloto |
