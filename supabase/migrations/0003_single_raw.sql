-- =============================================================================
-- Prime Raw — switch to a SINGLE whole raw material.
-- Client no longer tracks separate materials (chicken/beef/…). Instead there is
-- one raw-material total per factory, and each product just declares how much
-- raw material one box consumes.
-- Run this AFTER 0001_init.sql and 0002_admin.sql.
-- =============================================================================

-- Per-box raw-material consumption on the product.
alter table items add column if not exists raw_per_unit numeric not null default 0;

-- Single raw-material total held at each factory.
alter table factories add column if not exists raw_stock numeric not null default 0;

-- Simple top-up log (no material dimension).
create table if not exists raw_top_ups (
  id             uuid primary key default gen_random_uuid(),
  factory_id     uuid not null references factories(id) on delete cascade,
  quantity_added numeric not null check (quantity_added > 0),
  created_by     uuid references users(id) on delete set null,
  created_at     timestamptz not null default now()
);
alter table raw_top_ups enable row level security;
drop policy if exists raw_top_ups_select on raw_top_ups;
create policy raw_top_ups_select on raw_top_ups for select using (
  app_role() in ('owner', 'auditor') or factory_id = app_factory()
);

-- log_production: deduct the product's per-box amount from the factory's raw stock.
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

  update factories
     set raw_stock = raw_stock - coalesce(v_item.raw_per_unit, 0)
   where id = p_factory_id;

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

-- Owner tops up a factory's single raw-material total.
create or replace function top_up_raw(p_factory_id uuid, p_quantity numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if app_role() <> 'owner' then
    raise exception 'only the owner can top up raw material';
  end if;
  if p_quantity <= 0 then
    raise exception 'quantity must be positive';
  end if;

  insert into raw_top_ups (factory_id, quantity_added, created_by)
  values (p_factory_id, p_quantity, auth.uid());

  update factories set raw_stock = raw_stock + p_quantity where id = p_factory_id;
end;
$$;

-- Remove the old multi-material machinery.
drop function if exists top_up_material(uuid, uuid, numeric);
drop table if exists raw_materials cascade;   -- cascades to item_raw_materials, raw_material_stock, raw_material_top_ups
