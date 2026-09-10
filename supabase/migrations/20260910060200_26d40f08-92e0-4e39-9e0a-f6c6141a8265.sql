drop policy "ngo reads open and own listings" on public.listings;
drop policy "ngo updates open and own listings" on public.listings;
drop function if exists public.current_role_name();

create policy "ngo reads open and own listings" on public.listings
  for select to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'ngo')
    and (status = 'posted' or accepted_by_ngo_id = auth.uid())
  );

create policy "ngo updates open and own listings" on public.listings
  for update to authenticated
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'ngo')
    and (status = 'posted' or accepted_by_ngo_id = auth.uid())
  )
  with check (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'ngo')
    and accepted_by_ngo_id = auth.uid()
  );

revoke execute on function public.handle_new_user() from anon, authenticated, public;