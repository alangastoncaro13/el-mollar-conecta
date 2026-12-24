-- Datos con los que arranca el sitio. No hay publicaciones de ejemplo: los
-- ejemplos están solo en la demostración (js/demo).

insert into public.configuracion (clave, valor, descripcion) values
  ('publicaciones_por_dia', 10, 'Publicaciones nuevas por persona y por día'),
  ('clasificados_activos', 10, 'Clasificados activos por persona'),
  ('solicitudes_por_dia', 30, 'Solicitudes por persona y por día'),
  ('conversaciones_por_dia', 20, 'Conversaciones nuevas por persona y por día'),
  ('mensajes_por_hora', 60, 'Mensajes por persona y por hora'),
  ('reportes_por_dia', 10, 'Reportes por persona y por día'),
  ('imagenes_por_cuenta', 100, 'Imágenes guardadas por persona'),
  ('emprendimientos_pendientes', 3, 'Solicitudes de emprendimientos sin resolver por persona');

-- Las mismas que usa la página. Si se suma una en js/*-datos.js, hay que sumarla
-- acá con una migración nueva. Las del directorio se cambian desde el panel.
insert into public.categorias (modulo, id, nombre, icono, color) values
  ('emprendimientos', 'gastronomia', 'Gastronomía y alimentos', 'utensils', 'terracota'),
  ('emprendimientos', 'comercios', 'Comercios', 'store', 'oliva'),
  ('emprendimientos', 'hogar-jardin', 'Hogar y jardín', 'flower', 'salvia'),
  ('emprendimientos', 'tecnologia', 'Tecnología y automatización', 'cpu', 'marron'),
  ('emprendimientos', 'profesionales', 'Servicios profesionales', 'briefcase', 'arena'),
  ('emprendimientos', 'salud', 'Salud y bienestar', 'heart-pulse', 'terracota'),
  ('emprendimientos', 'construccion', 'Construcción y mantenimiento', 'hammer', 'marron'),
  ('emprendimientos', 'educacion', 'Educación y capacitaciones', 'graduation-cap', 'verde'),
  ('emprendimientos', 'logistica', 'Logística y envíos', 'package', 'verde'),
  ('emprendimientos', 'otros', 'Otros', 'shapes', 'arena'),
  ('ayuda', 'mandados', 'Mandados y favores', 'shopping-basket', 'arena'),
  ('ayuda', 'herramientas', 'Préstamo de herramientas', 'wrench', 'marron'),
  ('ayuda', 'perdidos', 'Objetos perdidos y encontrados', 'package-search', 'terracota'),
  ('ayuda', 'donaciones', 'Donaciones', 'gift', 'oliva'),
  ('ayuda', 'mascotas', 'Colaboración con mascotas', 'paw-print', 'salvia'),
  ('ayuda', 'cotidianas', 'Ayuda con tareas cotidianas', 'list-checks', 'verde'),
  ('ayuda', 'consultas', 'Consultas y recomendaciones', 'circle-question-mark', 'arena'),
  ('ayuda', 'otras', 'Otras necesidades', 'shapes', 'marron'),
  ('clasificados', 'hogar', 'Hogar y muebles', 'sofa', 'arena'),
  ('clasificados', 'jardin', 'Jardín y plantas', 'flower', 'salvia'),
  ('clasificados', 'herramientas', 'Herramientas', 'wrench', 'marron'),
  ('clasificados', 'tecnologia', 'Tecnología y electrónica', 'cpu', 'verde'),
  ('clasificados', 'electrodomesticos', 'Electrodomésticos', 'washing-machine', 'arena'),
  ('clasificados', 'construccion', 'Construcción y materiales', 'blocks', 'terracota'),
  ('clasificados', 'indumentaria', 'Indumentaria', 'shirt', 'salvia'),
  ('clasificados', 'deportes', 'Deportes y recreación', 'bike', 'oliva'),
  ('clasificados', 'vehiculos', 'Vehículos y accesorios', 'car-front', 'marron'),
  ('clasificados', 'inmuebles', 'Inmuebles', 'building', 'verde'),
  ('clasificados', 'otros', 'Otros', 'shapes', 'terracota'),
  ('actividades', 'deportes', 'Deportes', 'dumbbell', 'oliva'),
  ('actividades', 'bienestar', 'Salud y bienestar', 'heart-pulse', 'terracota'),
  ('actividades', 'naturaleza', 'Naturaleza y aire libre', 'trees', 'verde'),
  ('actividades', 'gastronomia', 'Gastronomía', 'utensils', 'arena'),
  ('actividades', 'talleres', 'Talleres y capacitaciones', 'graduation-cap', 'salvia'),
  ('actividades', 'arte', 'Arte y cultura', 'palette', 'marron'),
  ('actividades', 'familia', 'Actividades infantiles y familiares', 'baby', 'terracota'),
  ('actividades', 'ferias', 'Ferias y encuentros sociales', 'users', 'arena'),
  ('actividades', 'voluntariado', 'Voluntariado', 'hand-heart', 'verde'),
  ('actividades', 'otras', 'Otras actividades', 'shapes', 'salvia');

-- Los tres que ya estaban en el directorio, con los mismos datos. Quedan
-- aprobados porque ya eran públicos. Su responsable se asigna desde el panel.
insert into public.emprendimientos (id, nombre, categoria, resumen, lema, descripcion, modalidad, ofrece, web, icono, proxima_apertura, estado) values
  ('drugstore-el-mollar', 'Drugstore El Mollar', 'comercios', 'Productos de consumo cotidiano, promociones y encargos.',
    'Productos, promociones y encargos', null, null, '{}', 'https://drugstoremollar1.github.io/', 'shopping-cart', false, 'aprobado'),
  ('soluciones-tecnologicas', 'Soluciones Tecnológicas', 'tecnologia', 'Diseño e instalación de soluciones personalizadas para hogares, jardines y espacios productivos.',
    'Domótica, hidroponía, riego automatizado y capacitaciones', null, null,
    array['Domótica residencial', 'Hidroponía', 'Riego automatizado', 'Gestión inteligente del agua', 'Capacitaciones'], null, 'leaf', true, 'aprobado'),
  ('envios-el-mollar', 'Envíos El Mollar', 'logistica', 'Compras, encargos, retiros y entregas programadas.', 'Compras, retiros y entregas programadas',
    'Servicio de logística local pensado para facilitar las compras, los retiros y las entregas de los vecinos de El Mollar, conectando el barrio con Cerrillos y Salta capital.',
    'Al comienzo va a trabajar con solicitudes y recorridos programados, sujetos a disponibilidad y a la evaluación de cada pedido.',
    array['Compras y mandados personalizados', 'Retiro de compras previamente abonadas', 'Retiro de encomiendas', 'Entrega de paquetes', 'Envíos entre vecinos',
      'Delivery gastronómico', 'Distribución para comercios y emprendimientos', 'Recorridos programados hacia Salta capital y Cerrillos'], null, null, true, 'aprobado');

-- Los documentos ahora hablan de publicaciones, mensajes y moderación. Quien ya
-- tenía cuenta los vuelve a aceptar en Mi perfil.
insert into public.documentos_legales (documento, version) values ('terminos', '2026-12-24'), ('privacidad', '2026-12-24');
