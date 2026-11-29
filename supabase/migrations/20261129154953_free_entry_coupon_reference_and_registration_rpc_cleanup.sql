create or replace function public.redeem_points_for_free_entry(p_mode public.tournament_mode)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_cost integer; v_balance bigint; v_coupon uuid:=gen_random_uuid();
begin
 if v_uid is null then raise exception 'Sign in required'; end if;
 if p_mode='solo' then v_cost:=100; elsif p_mode='duo' then v_cost:=200; elsif p_mode='squad' then v_cost:=400; else raise exception 'TDM is not eligible for points redemption'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_uid::text,1));
 select coalesce(sum(points),0) into v_balance from public.points_ledger where user_id=v_uid;
 if v_balance<v_cost then raise exception 'Not enough points. Required: %',v_cost; end if;
 insert into public.points_ledger(user_id,points,reason,reference) values(v_uid,-v_cost,'free_entry_redeem','coupon:'||v_coupon::text);
 insert into public.free_entry_coupons(id,user_id,mode,points_cost) values(v_coupon,v_uid,p_mode,v_cost);
 insert into public.audit_logs(actor_user_id,action,entity_type,entity_id,details) values(v_uid,'points.redeemed_for_free_entry','free_entry_coupon',v_coupon::text,jsonb_build_object('mode',p_mode,'cost',v_cost));
 return v_coupon;
end $$;
revoke all on function public.redeem_points_for_free_entry(public.tournament_mode) from public,anon;grant execute on function public.redeem_points_for_free_entry(public.tournament_mode) to authenticated;
drop function if exists public.register_for_tournament(uuid,uuid);