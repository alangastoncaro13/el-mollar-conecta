# Diseño

Identidad visual definitiva de El Mollar Conecta, a partir del diseño que aportó la persona responsable el 25 de diciembre de 2026. Reemplaza a las anteriores. Transmite comunidad, naturaleza, cercanía, confianza y pertenencia.

## Principios

- Primero el celular. Pocas palabras, acciones claras, iconos de una sola familia ([Lucide](https://lucide.dev)).
- Las herramientas comunitarias van antes y ocupan más lugar que los emprendimientos.
- Bordes finos en vez de sombras. Sin animaciones ni adornos que compitan con la navegación.

## Colores

Están en `css/variables.css`. Ningún otro archivo escribe un color de la paleta a mano.

| Variable | Valor | Uso |
| --- | --- | --- |
| `--color-fondo` | `#f7f7f2` | Fondo de la página |
| `--color-superficie` | `#ffffff` | Tarjetas, menú y campos |
| `--color-suave` | `#e3e9dc` | Opción activa, círculos de iconos, notas |
| `--color-principal` | `#52745b` | Botones, etiquetas y logo |
| `--color-principal-oscuro` | `#2f5040` | Botón al pasar el cursor, filtro elegido, enlaces |
| `--color-acento` | `#a9bd9f` | Trazo del título, bordes punteados |
| `--color-texto` | `#263d32` | Texto |
| `--color-texto-suave` | `#56675d` | Texto secundario |

Las clases `tono-*` dan a categorías y estados un fondo claro con su color de icono. El terracota y el marrón quedan solo para eso. Sobre `--color-suave` el texto va en `--color-texto`: el verde principal no llega al contraste necesario en letra chica.

## Tipografía

Manrope, una sola familia variable guardada en el sitio. Títulos en 800, nombres en 700, texto en 400 a 600.

## Navegación

| Pantalla | Cómo se ve |
| --- | --- |
| Celular y tableta | Barra inferior: Inicio, Explorar, Publicar, Actividad y Perfil. Mensajes y Notificaciones, en el encabezado |
| Desde 68rem de ancho | Menú lateral con las siete opciones |

Se arma con `NAVEGACION`, en `js/data.js`. `lateral: true` marca las que en el celular van al encabezado. Sin sesión, Perfil dice Ingresar.

## Inicio

1. Título, buscador e imagen de portada.
2. Accesos a las herramientas. Una nueva se suma en `HERRAMIENTAS` y la fila se acomoda sola.
3. Comunicados, si hay.
4. Lo último en el barrio.
5. Emprendimientos, con foto y nombre, en orden alfabético.

## Logo

Dos hojas, en `assets/logo.svg`. El icono de la aplicación las lleva en claro sobre el verde principal. No se combina con los logos de Envíos El Mollar ni de Soluciones Tecnológicas.

## Imágenes

- Las generadas o ilustrativas llevan la aclaración a la vista. De dónde sale cada una está en el [README](../README.md#fotos).
- No se inventan fachadas, vehículos, personas ni trabajos. El Drugstore muestra un icono hasta tener una foto real del local.
- Una foto propia siempre reemplaza a la ilustrativa.
