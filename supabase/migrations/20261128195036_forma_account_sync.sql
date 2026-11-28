begin;

create table public.forma_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.forma_members enable row level security;
revoke all on public.forma_members from public, anon, authenticated;
grant select on public.forma_members to authenticated;
create policy forma_member_self on public.forma_members for select to authenticated
  using (user_id = (select auth.uid()));

-- A workout owns its exercise/set snapshot. No child can address another account's workout.
create table public.forma_records (
  user_id uuid not null default auth.uid() references public.forma_members(user_id) on delete cascade,
  kind text not null check (kind in ('setting', 'workout', 'exercise', 'food', 'measurement', 'template', 'machine', 'chat')),
  record_id text not null check (length(record_id) between 1 and 256),
  revision integer not null check (revision > 0),
  payload jsonb,
  primary key (user_id, kind, record_id),
  check (payload is null or (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 131072)),
  check (payload is null or case kind
    when 'workout' then jsonb_typeof(payload->'exercises') is not distinct from 'array'
    when 'chat' then jsonb_typeof(payload->'msgs') is not distinct from 'array'
    when 'template' then jsonb_typeof(payload->'items') is not distinct from 'array'
    when 'measurement' then jsonb_typeof(payload->'values') is not distinct from 'object'
    else true end)
);
alter table public.forma_records enable row level security;
revoke all on public.forma_records from public, anon, authenticated;
grant select, insert on public.forma_records to authenticated;
grant update (payload, revision) on public.forma_records to authenticated;
create policy forma_records_read on public.forma_records for select to authenticated
  using (user_id = (select auth.uid()));
create policy forma_records_add on public.forma_records for insert to authenticated
  with check (user_id = (select auth.uid()) and revision = 1);
create policy forma_records_change on public.forma_records for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Small receipts record committed operations so a lost response never replays a write.
create table public.forma_receipts (
  user_id uuid not null default auth.uid() references public.forma_members(user_id) on delete cascade,
  mutation_id uuid not null,
  fingerprint bytea not null check (octet_length(fingerprint) = 32),
  revision integer not null check (revision > 0),
  primary key (user_id, mutation_id)
);
alter table public.forma_receipts enable row level security;
revoke all on public.forma_receipts from public, anon, authenticated;
grant select, insert on public.forma_receipts to authenticated;
create policy forma_receipts_read on public.forma_receipts for select to authenticated
  using (user_id = (select auth.uid()));
create policy forma_receipts_add on public.forma_receipts for insert to authenticated
  with check (user_id = (select auth.uid()));

create function public.forma_push(operations jsonb)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  owner uuid := auth.uid();
  op jsonb;
  result jsonb := '[]'::jsonb;
  op_id uuid;
  op_kind text;
  op_record text;
  op_base integer;
  op_payload jsonb;
  op_hash bytea;
  prior_hash bytea;
  rev integer;
begin
  if owner is null or not exists (select 1 from public.forma_members where user_id = owner) then
    raise exception 'Forma membership required' using errcode = '42501';
  end if;
  if jsonb_typeof(operations) is distinct from 'array' or octet_length(operations::text) > 524288 then
    raise exception 'Invalid operation batch' using errcode = '22023';
  end if;
  if jsonb_array_length(operations) > 20 then
    raise exception 'Too many operations' using errcode = '22023';
  end if;
  -- Serialize each owner's RPCs, including duplicate deliveries and concurrent devices.
  perform pg_advisory_xact_lock(hashtextextended(owner::text, 62154));
  for op in select value from jsonb_array_elements(operations) loop
    op_id := (op->>'id')::uuid;
    op_kind := op->>'kind';
    op_record := op->>'recordId';
    op_base := (op->>'base')::integer;
    op_payload := nullif(op->'payload', 'null'::jsonb);
    if op_id is null or op_kind is null or op_record is null or op_base is null or op_base < 0 or not (op ? 'payload') then
      raise exception 'Malformed operation' using errcode = '22023';
    end if;
    op_hash := sha256(convert_to(op::text, 'UTF8'));
    select fingerprint, revision into prior_hash, rev from public.forma_receipts
      where user_id = owner and mutation_id = op_id;
    if found then
      if prior_hash <> op_hash then
        raise exception 'Mutation ID reused with different data' using errcode = '22023';
      end if;
    else
      if op_base = 0 then
        insert into public.forma_records (user_id, kind, record_id, revision, payload)
          values (owner, op_kind, op_record, 1, op_payload)
          on conflict (user_id, kind, record_id) do nothing
          returning revision into rev;
      else
        update public.forma_records as target set revision = target.revision + 1, payload = op_payload
          where target.user_id = owner and target.kind = op_kind and target.record_id = op_record and target.revision = op_base
          returning target.revision into rev;
      end if;
      if rev is not null then
        insert into public.forma_receipts (user_id, mutation_id, fingerprint, revision)
          values (owner, op_id, op_hash, rev);
      end if;
    end if;
    result := result || jsonb_build_array(jsonb_build_object('id', op_id, 'revision', rev));
  end loop;
  return result;
end;
$$;
revoke all on function public.forma_push(jsonb) from public, anon, authenticated;
grant execute on function public.forma_push(jsonb) to authenticated;

commit;
