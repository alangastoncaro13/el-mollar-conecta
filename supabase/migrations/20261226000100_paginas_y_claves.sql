-- Las páginas propias de dos emprendimientos ya están publicadas. Solo completa las que no tenían una cargada.
update public.emprendimientos set web = 'https://envios-el-mollar.alangastoncaro13.workers.dev/', proxima_apertura = false
  where id = 'envios-el-mollar' and web is null;
update public.emprendimientos set web = 'https://soluciones-tecnologicas.alangastoncaro13.workers.dev/', proxima_apertura = false
  where id = 'soluciones-tecnologicas' and web is null;

-- Claves foráneas que no tenían índice.
create index aceptaciones_documento on public.aceptaciones (documento, version);
create index roles_usuario_asignado_por on public.roles_usuario (asignado_por);
create index suspensiones_suspendida_por on public.suspensiones (suspendida_por);
