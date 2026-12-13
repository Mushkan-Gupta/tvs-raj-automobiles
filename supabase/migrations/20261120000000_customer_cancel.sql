-- Let customers cancel their own online order while status is 'new' or 'packed'.
-- Do NOT run automatically; apply through Supabase migration workflow.

alter table public.orders
  add column if not exists cancelled_by text
  check (cancelled_by in ('customer', 'staff'));

-- ---------------------------------------------------------------------------
-- customer_cancel_order(): customer self-cancel in one transaction.
--   - Locks the order row FOR UPDATE and checks ownership (p_user_id).
--   - Idempotent if already cancelled (returns set_order_status no_change=true).
--   - Rejects shipped / delivered with 'TOO_LATE'.
--   - Delegates stock reservation release + payment_status/cancel_reason update
--     to set_order_status(), then marks cancelled_by = 'customer'.
-- ---------------------------------------------------------------------------
create or replace function public.customer_cancel_order(
  p_order_id uuid,
  p_user_id  uuid,
  p_reason   text
)
returns table (
  order_id         uuid,
  order_no         text,
  old_status       text,
  new_status       text,
  changed_part_ids uuid[],
  no_change        boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select o.*
    into v_order
    from public.orders o
   where o.id = p_order_id
     for update;

  if not found or p_user_id is null or v_order.user_id is distinct from p_user_id then
    raise exception 'Order not found';
  end if;

  if v_order.status = 'cancelled' then
    return query
      select s.order_id, s.order_no, s.old_status, s.new_status, s.changed_part_ids, s.no_change
        from public.set_order_status(p_order_id, 'cancelled', null, null, p_reason) as s;
    return;
  end if;

  if v_order.status not in ('new', 'packed') then
    raise exception 'TOO_LATE';
  end if;

  if char_length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'Cancel reason is required';
  end if;

  return query
    select s.order_id, s.order_no, s.old_status, s.new_status, s.changed_part_ids, s.no_change
      from public.set_order_status(p_order_id, 'cancelled', null, null, p_reason) as s;

  update public.orders o
     set cancelled_by = 'customer'
   where o.id = p_order_id;
end;
$$;

revoke all on function public.customer_cancel_order(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.customer_cancel_order(uuid, uuid, text)
  to service_role;

grant select, update on public.orders to service_role;
