-- VOLVER A TI · ORÍGENES — 006 · El embajador en Venezuela es Carlos Quintero (antes figuraba «Miguel Quintero»).
-- Se ejecuta después de 005_perfil_fotos.sql. Se puede ejecutar varias veces.
-- El identificador interno «miguel» se conserva: lo usan el reparto de pedidos, vt_route() y los registros asignados.
update public.team_members set full_name = 'Carlos Quintero', updated_at = now()
where id = 'miguel' and full_name is distinct from 'Carlos Quintero';
