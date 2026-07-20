-- =============================================================================
-- Demo seed data (optional). Run AFTER 0001_init.sql.
-- Factories / materials / items need no auth user, so they can be seeded freely.
-- =============================================================================

-- Factories
insert into factories (id, name, location) values
  ('11111111-1111-1111-1111-111111111111', 'Manchester Plant', 'Manchester, UK'),
  ('22222222-2222-2222-2222-222222222222', 'Bristol Plant', 'Bristol, UK');

-- Raw materials
insert into raw_materials (id, name, unit) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Chicken', 'kg'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'Apple', 'kg'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'Beef', 'kg'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'Tripe', 'kg');

-- Items (finished goods) — barcode = EAN-13 on the sticker
insert into items (id, sku, name, barcode, approved) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'PR-CHK-APL', 'Chicken & Apple', '5061116880020', true),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'PR-BEEF-TRP', 'Beef & Tripe', '5061116880037', true);

-- Consumption formulas
insert into item_raw_materials (item_id, raw_material_id, quantity_consumed_per_unit) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 0.3),  -- Chicken
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002', 0.1),  -- Apple
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000003', 0.35), -- Beef
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000004', 0.15); -- Tripe

-- Opening stock per factory
insert into raw_material_stock (factory_id, raw_material_id, total_quantity)
select f.id, m.id, 500
from factories f cross join raw_materials m;

-- -----------------------------------------------------------------------------
-- Owner / manager / auditor accounts:
-- Auth users can't be inserted with plain SQL. Create them in the Supabase
-- dashboard (Authentication > Users > Add user, with a password), then run e.g.:
--
--   insert into users (id, name, email, role, factory_id) values
--     ('<auth-user-uuid>', 'Owner Name',   'owner@primeraw.co',   'owner',   null),
--     ('<auth-user-uuid>', 'Mcr Manager',  'mcr@primeraw.co',     'manager', '11111111-1111-1111-1111-111111111111'),
--     ('<auth-user-uuid>', 'Field Auditor','auditor@primeraw.co', 'auditor', null);
--
-- Or just create the owner this way and add managers/auditors from the in-app
-- User Management screen afterwards.
-- -----------------------------------------------------------------------------
