-- Semilla de datos ficticios (fase 2, PLAYBOOK.md).
-- Ningún correo real: todos usan dominios reservados para documentación (example.com/example.org).
-- Idempotente: ids fijos + on conflict (id) do nothing, se puede reejecutar sin duplicar.
--
-- Incluye a propósito una fila con `eliminado_en` no nulo para comprobar en la fase 3 que
-- toda lectura normal la excluye.

insert into public.users (id, nombre, correo, pais, estatus, creado_en, eliminado_en)
values
  ('11111111-1111-4111-8111-111111111111', 'Ana Torres',   'ana.torres@example.com',    'Venezuela', 'activo',     now() - interval '40 days', null),
  ('22222222-2222-4222-8222-222222222222', 'Bruno Salas',  'bruno.salas@example.com',   'Colombia',  'activo',     now() - interval '32 days', null),
  ('33333333-3333-4333-8333-333333333333', 'Carla Mendez', 'carla.mendez@example.org',  'Chile',     'no activo',  now() - interval '21 days', null),
  ('44444444-4444-4444-8444-444444444444', 'Diego Rivas',  'diego.rivas@example.com',   'Perú',      'activo',     now() - interval '12 days', null),
  ('55555555-5555-4555-8555-555555555555', 'Elena Prado',  'elena.prado@example.org',   'México',    'no activo',  now() - interval '6 days',  null),
  ('66666666-6666-4666-8666-666666666666', 'Fabian Ortega','fabian.ortega@example.com', 'Argentina', 'activo',     now() - interval '60 days', now() - interval '5 days')
on conflict (id) do nothing;
