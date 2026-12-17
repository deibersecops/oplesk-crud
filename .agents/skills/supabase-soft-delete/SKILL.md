---
name: supabase-soft-delete
description: Usar al crear o cambiar tablas y consultas de usuarios en Supabase.
---
1. Crea el cambio con: supabase migration new <nombre>
2. Activa RLS y concede solo los permisos que la API necesita.
3. Toda lectura excluye los registros con eliminado_en.
4. Eliminar = actualizar eliminado_en.
5. Aplica con supabase db push y confirma el resultado.