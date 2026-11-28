begin;
alter table public.forma_records add column change_seq bigint;
with ordered as (
  select user_id, kind, record_id, row_number() over (partition by user_id order by kind, record_id) as seq
  from public.forma_records
)
update public.forma_records as record set change_seq = ordered.seq from ordered
  where (record.user_id, record.kind, record.record_id) = (ordered.user_id, ordered.kind, ordered.record_id);
alter table public.forma_records alter column change_seq set not null;
create unique index forma_records_owner_change on public.forma_records (user_id, change_seq);

revoke insert on public.forma_records from authenticated;
grant insert (user_id, kind, record_id, payload, revision) on public.forma_records to authenticated;

-- Allocate the cursor under the same per-owner lock as forma_push so a pull
-- cannot advance past an older, still uncommitted change by the same owner.
create function public.forma_stamp_change()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.revision <> old.revision + 1 then
    raise exception 'Invalid revision' using errcode = '22023';
  end if;
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'Invalid owner' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 62154));
  select coalesce(max(change_seq), 0) + 1 into new.change_seq
    from public.forma_records where user_id = new.user_id;
  return new;
end;
$$;
revoke all on function public.forma_stamp_change() from public, anon, authenticated;
create trigger forma_stamp_change before insert or update on public.forma_records
  for each row execute function public.forma_stamp_change();
commit;
