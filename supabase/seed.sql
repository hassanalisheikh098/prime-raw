-- =============================================================================
-- Demo seed data (optional). Run AFTER 0001_init.sql, 0002_admin.sql, 0003_single_raw.sql.
-- Single whole-raw-material model.
-- =============================================================================

-- Factories, each with an opening raw-material total.
insert into factories (id, name, location, raw_stock) values
  ('11111111-1111-1111-1111-111111111111', 'Manchester Plant', 'Manchester, UK', 500),
  ('22222222-2222-2222-2222-222222222222', 'Bristol Plant', 'Bristol, UK', 500);

-- Products — barcode = EAN-13 on the sticker, raw_per_unit = raw material used per box.
insert into items (id, sku, name, barcode, approved, raw_per_unit) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'PR-CHK-APL', 'Chicken & Apple', '5061116880028', true, 0.4),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'PR-BEEF-TRP', 'Beef & Tripe', '5061116880035', true, 0.5);

-- -----------------------------------------------------------------------------
-- Owner / manager / auditor accounts: create in the Supabase dashboard
-- (Authentication > Users > Add user), then link the profile row, e.g.:
--
--   insert into users (id, name, email, role, factory_id) values
--     ('<auth-user-uuid>', 'Owner Name', 'owner@primeraw.co', 'owner', null);
-- -----------------------------------------------------------------------------
