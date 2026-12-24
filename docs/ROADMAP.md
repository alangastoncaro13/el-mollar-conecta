# Hoja de ruta

Etapas, prioridades y pendientes. Ninguna etapa empieza sin autorización. El estado real de cada función está en [Estado del proyecto](PROJECT_STATUS.md).

## Hecho

| Etapa | Qué dejó |
| --- | --- |
| 1 y 2 | Repositorio, GitHub Pages, identidad visual y pantalla principal |
| 3 | Directorio de emprendimientos |
| 4 a 7 | Interfaz de Viajes, Ayuda vecinal, Clasificados y Actividades |
| 8 | Cuentas, perfiles y roles con Supabase |
| 9 | Módulos conectados a la base, mensajes, notificaciones, panel y moderación |
| Auditoría | Revisión completa y documentación permanente |

## Siguiente recomendada: correcciones de seguridad

Es chica y conviene hacerla antes que cualquier función nueva.

1. Dejar el registro en un estado claro hasta el lanzamiento.
2. Una migración nueva que corrija los hallazgos del informe privado de la auditoría.
3. Un caso en `supabase/pruebas/seguridad.sql` por cada corrección.
4. Ajustar la CSP y los comentarios que quedaron viejos.

Está terminada cuando cada caso falla antes de la migración, pasa después, y siguen pasando los 153 actuales.

Los hallazgos no se detallan acá porque el repositorio es público. Ver [Seguridad](SECURITY.md#riesgos-abiertos).

## Después, en orden propuesto

| Orden | Etapa | Depende de |
| --- | --- | --- |
| 1 | Pruebas integrales, guardadas en el repositorio | Correcciones de seguridad |
| 2 | Navegación: "Explorar" y recorridos entre módulos | |
| 3 | Búsqueda general, en lugar del buscador visual | Navegación |
| 4 | Publicaciones centralizadas de todos los módulos | Búsqueda |
| 5 | Notificaciones: qué se avisa y por dónde | Correo, si salen del sitio |
| 6 | Seguridad y moderación: segunda revisión, con uso real | |
| 7 | Imágenes y rendimiento | |
| 8 | PWA e instalación en el teléfono | Rendimiento |
| 9 | Prueba piloto con pocos vecinos | Todos los requisitos de abajo |
| 10 | Lanzamiento comunitario | Resultado del piloto |

Son los puntos previstos por la persona responsable. El orden es una propuesta.

## Requisitos para el piloto

- [ ] Hallazgos de la auditoría corregidos.
- [ ] Servicio de correo (SMTP) configurado y registro probado con un correo real.
- [ ] Términos y privacidad revisados por un profesional.
- [ ] Correo de contacto publicado.
- [ ] Una segunda persona de confianza en la administración.
- [ ] Una rutina de copias de seguridad.
- [ ] Prueba en teléfonos reales, con fotos y recuperación de contraseña.

## Más adelante, en otros repositorios

Páginas de Envíos El Mollar y Soluciones Tecnológicas. No se publican bajo `alangastoncaro13.github.io`. Las reglas están en [Base de datos](base-de-datos.md#páginas-comerciales-independientes).

## Fuera de alcance

Pagos dentro del sitio, comisiones, tarifas de viajes e intermediación en ventas.
