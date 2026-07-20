-- =============================================================================
-- Prime Raw — Factory Production & Inventory Tracking (spec v3.0, barcode-based)
-- Schema + Row-Level Security + transactional scan/top-up functions.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table factories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  location   text,
  created_at timestamptz not null default now()
);

-- Profile row per auth user. id matches auth.users.id.
create table users (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  email      text not null,
  role       text not null check (role in ('owner', 'manager', 'auditor')),
  factory_id uuid references factories(id),          -- NULL for owner / auditor
  created_at timestamptz not null default now()
);

-- Finished goods. barcode = the EAN-13 already printed on the sticker.
create table items (
  id         uuid primary key default gen_random_uuid(),
  sku        text,
  name       text not null,
  barcode    text not null unique,                   -- core lookup key
  approved   boolean not null default true,          -- false = manager-created, awaiting owner review
  created_by uuid references users(id),
  created_at timestamptz not null default now()
);

create table raw_materials (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  unit       text not null,                          -- e.g. 'kg'
  created_at timestamptz not null default now()
);

-- One row per (factory, raw_material).
create table raw_material_stock (
  factory_id      uuid not null references factories(id) on delete cascade,
  raw_material_id uuid not null references raw_materials(id) on delete cascade,
  total_quantity  numeric not null default 0,
  primary key (factory_id, raw_material_id)
);

-- Consumption formula: a product may consume multiple raw materials.
create table item_raw_materials (
  item_id                    uuid not null references items(id) on delete cascade,
  raw_material_id            uuid not null references raw_materials(id) on delete cascade,
  quantity_consumed_per_unit numeric not null check (quantity_consumed_per_unit >= 0),
  primary key (item_id, raw_material_id)
);

-- Production log — one row per scan.
create table production_logs (
  id              uuid primary key default gen_random_uuid(),
  item_id         uuid not null references items(id),
  factory_id      uuid not null references factories(id),
  barcode_scanned text not null,
  scanned_by      uuid references users(id),
  scanned_at      timestamptz not null default now(),
  note            text
);
create index on production_logs (factory_id, scanned_at);
create index on production_logs (item_id, scanned_at);

create table raw_material_top_ups (
  id              uuid primary key default gen_random_uuid(),
  factory_id      uuid not null references factories(id) on delete cascade,
  raw_material_id uuid not null references raw_materials(id) on delete cascade,
  quantity_added  numeric not null check (quantity_added > 0),
  created_by      uuid references users(id),
  created_at      timestamptz not null default now()
);

-- Soft duplicate-awareness. Informational nudge, never a rejection.
create table scan_flags (
  id                uuid primary key default gen_random_uuid(),
  production_log_id uuid not null references production_logs(id) on delete cascade,
  factory_id        uuid not null references factories(id) on delete cascade,
  flag_reason       text not null,                   -- 'rapid_repeat_scan'
  created_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Auth helpers (SECURITY DEFINER so they bypass RLS and avoid recursion)
-- ---------------------------------------------------------------------------

create or replace function app_role()
returns text language sql stable security definer set search_path = public as $$
  select role from users where id = auth.uid();
$$;

create or replace function app_factory()
returns uuid language sql stable security definer set search_path = public as $$
  select factory_id from users where id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------------

alter table factories           enable row level security;
alter table users               enable row level security;
alter table items               enable row level security;
alter table raw_materials       enable row level security;
alter table raw_material_stock  enable row level security;
alter table item_raw_materials  enable row level security;
alter table production_logs     enable row level security;
alter table raw_material_top_ups enable row level security;
alter table scan_flags          enable row level security;

-- factories: owner/auditor see all, manager sees own. Owner manages.
create policy factories_select on factories for select using (
  app_role() in ('owner', 'auditor') or id = app_factory()
);
create policy factories_write on factories for all using (app_role() = 'owner') with check (app_role() = 'owner');

-- users: owner all; auditor read all; manager sees own factory + self.
create policy users_select on users for select using (
  app_role() in ('owner', 'auditor')
  or id = auth.uid()
  or factory_id = app_factory()
);
create policy users_write on users for all using (app_role() = 'owner') with check (app_role() = 'owner');

-- items / raw_materials / formulas: any authenticated user reads; owner manages.
create policy items_select on items for select using (auth.uid() is not null);
create policy items_write on items for all using (app_role() = 'owner') with check (app_role() = 'owner');

create policy raw_materials_select on raw_materials for select using (auth.uid() is not null);
create policy raw_materials_write on raw_materials for all using (app_role() = 'owner') with check (app_role() = 'owner');

create policy item_rm_select on item_raw_materials for select using (auth.uid() is not null);
create policy item_rm_write on item_raw_materials for all using (app_role() = 'owner') with check (app_role() = 'owner');

-- stock / logs / flags: owner+auditor all, manager own factory. Writes go through functions.
create policy stock_select on raw_material_stock for select using (
  app_role() in ('owner', 'auditor') or factory_id = app_factory()
);
create policy stock_owner_write on raw_material_stock for all using (app_role() = 'owner') with check (app_role() = 'owner');

create policy logs_select on production_logs for select using (
  app_role() in ('owner', 'auditor') or factory_id = app_factory()
);

create policy topups_select on raw_material_top_ups for select using (
  app_role() in ('owner', 'auditor') or factory_id = app_factory()
);

create policy flags_select on scan_flags for select using (
  app_role() in ('owner', 'auditor') or factory_id = app_factory()
);

-- ---------------------------------------------------------------------------
-- Business logic functions (SECURITY DEFINER — permission checks are explicit)
-- ---------------------------------------------------------------------------

-- Scan a box: log production + deduct every raw material in the item's formula.
-- Returns a JSON result describing what happened.
create or replace function log_production(p_barcode text, p_factory_id uuid, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role       text := app_role();
  v_factory    uuid := app_factory();
  v_item       items%rowtype;
  v_log_id     uuid;
  v_rapid      boolean := false;
begin
  if v_role not in ('owner', 'manager') then
    raise exception 'not authorised to log production';
  end if;

  -- Managers are locked to their own factory regardless of what is passed in.
  if v_role = 'manager' then
    p_factory_id := v_factory;
  end if;
  if p_factory_id is null then
    raise exception 'factory is required';
  end if;

  select * into v_item from items where barcode = p_barcode;

  -- Unknown barcode: nothing is logged; caller is prompted to map it first.
  if not found then
    return jsonb_build_object('status', 'unknown', 'barcode', p_barcode);
  end if;

  insert into production_logs (item_id, factory_id, barcode_scanned, scanned_by, note)
  values (v_item.id, p_factory_id, p_barcode, auth.uid(), p_note)
  returning id into v_log_id;

  -- Deduct each linked raw material from this factory's stock.
  -- The inserted delta is already negative, so on conflict we simply add it.
  insert into raw_material_stock (factory_id, raw_material_id, total_quantity)
  select p_factory_id, irm.raw_material_id, -irm.quantity_consumed_per_unit
  from item_raw_materials irm
  where irm.item_id = v_item.id
  on conflict (factory_id, raw_material_id)
  do update set total_quantity = raw_material_stock.total_quantity + excluded.total_quantity;

  -- Rapid-repeat soft flag: same barcode + factory within 10 seconds.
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

-- Map a first-seen barcode to a product. Owner-created = approved; manager-created = pending review.
create or replace function map_barcode(p_barcode text, p_name text, p_sku text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_role text := app_role();
  v_item items%rowtype;
begin
  if v_role not in ('owner', 'manager') then
    raise exception 'not authorised to map barcodes';
  end if;

  select * into v_item from items where barcode = p_barcode;
  if found then
    return jsonb_build_object('status', 'exists', 'item_id', v_item.id, 'item_name', v_item.name);
  end if;

  insert into items (sku, name, barcode, approved, created_by)
  values (p_sku, p_name, p_barcode, v_role = 'owner', auth.uid())
  returning * into v_item;

  return jsonb_build_object('status', 'created', 'item_id', v_item.id, 'item_name', v_item.name, 'approved', v_item.approved);
end;
$$;

-- Owner review of a manager-created mapping: correct name/sku if needed, then approve.
create or replace function review_mapping(p_item_id uuid, p_name text, p_sku text, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if app_role() <> 'owner' then
    raise exception 'not authorised';
  end if;
  update items
     set name = coalesce(nullif(p_name, ''), name),
         sku = p_sku,
         approved = case when p_approve then true else approved end
   where id = p_item_id;
end;
$$;

-- Owner tops up raw material at a factory.
create or replace function top_up_material(p_factory_id uuid, p_raw_material_id uuid, p_quantity numeric)
returns void language plpgsql security definer set search_path = public as $$
begin
  if app_role() <> 'owner' then
    raise exception 'only the owner can top up raw material';
  end if;
  if p_quantity <= 0 then
    raise exception 'quantity must be positive';
  end if;

  insert into raw_material_top_ups (factory_id, raw_material_id, quantity_added, created_by)
  values (p_factory_id, p_raw_material_id, p_quantity, auth.uid());

  insert into raw_material_stock (factory_id, raw_material_id, total_quantity)
  values (p_factory_id, p_raw_material_id, p_quantity)
  on conflict (factory_id, raw_material_id)
  do update set total_quantity = raw_material_stock.total_quantity + excluded.total_quantity;
end;
$$;
