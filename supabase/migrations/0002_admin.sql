-- =============================================================================
-- Prime Raw — lifecycle management (archive/restore, safe delete)
-- Run this AFTER 0001_init.sql.
-- =============================================================================

-- Active flags: archived rows stay for history but hide from normal use.
alter table items         add column if not exists active boolean not null default true;
alter table raw_materials add column if not exists active boolean not null default true;
alter table users         add column if not exists active boolean not null default true;

-- Deleting a user should null-out their references rather than fail/erase history.
alter table production_logs drop constraint if exists production_logs_scanned_by_fkey;
alter table production_logs
  add constraint production_logs_scanned_by_fkey
  foreign key (scanned_by) references users(id) on delete set null;

alter table items drop constraint if exists items_created_by_fkey;
alter table items
  add constraint items_created_by_fkey
  foreign key (created_by) references users(id) on delete set null;

alter table raw_material_top_ups drop constraint if exists raw_material_top_ups_created_by_fkey;
alter table raw_material_top_ups
  add constraint raw_material_top_ups_created_by_fkey
  foreign key (created_by) references users(id) on delete set null;

-- log_production now refuses archived products (returns status 'inactive').
create or replace function log_production(p_barcode text, p_factory_id uuid, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role    text := app_role();
  v_factory uuid := app_factory();
  v_item    items%rowtype;
  v_log_id  uuid;
  v_rapid   boolean := false;
begin
  if v_role not in ('owner', 'manager') then
    raise exception 'not authorised to log production';
  end if;

  if v_role = 'manager' then
    p_factory_id := v_factory;
  end if;
  if p_factory_id is null then
    raise exception 'factory is required';
  end if;

  select * into v_item from items where barcode = p_barcode;

  if not found then
    return jsonb_build_object('status', 'unknown', 'barcode', p_barcode);
  end if;

  if not v_item.active then
    return jsonb_build_object('status', 'inactive', 'item_name', v_item.name, 'barcode', p_barcode);
  end if;

  insert into production_logs (item_id, factory_id, barcode_scanned, scanned_by, note)
  values (v_item.id, p_factory_id, p_barcode, auth.uid(), p_note)
  returning id into v_log_id;

  insert into raw_material_stock (factory_id, raw_material_id, total_quantity)
  select p_factory_id, irm.raw_material_id, -irm.quantity_consumed_per_unit
  from item_raw_materials irm
  where irm.item_id = v_item.id
  on conflict (factory_id, raw_material_id)
  do update set total_quantity = raw_material_stock.total_quantity + excluded.total_quantity;

  select exists (
    select 1 from production_logs
    where barcode_scanned = p_barcode
      and factory_id = p_factory_id
      and id <> v_log_id
      and scanned_at > now() - interval '10 seconds'
  ) into v_rapid;

  if v_rapid then
    insert into scan_flags (production_log_id, factory_id, flag_reason)
    values (v_log_id, p_factory_id, 'rapid_repeat_scan');
  end if;

  return jsonb_build_object(
    'status', 'logged',
    'production_log_id', v_log_id,
    'item_id', v_item.id,
    'item_name', v_item.name,
    'approved', v_item.approved,
    'rapid_repeat', v_rapid
  );
end;
$$;
