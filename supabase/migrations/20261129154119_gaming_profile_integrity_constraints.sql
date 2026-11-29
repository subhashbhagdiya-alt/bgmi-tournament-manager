alter table public.player_game_profiles add constraint player_game_profiles_uid_format_check check(gaming_uid ~ '^[0-9]{5,20}$');
alter table public.player_game_profiles add constraint player_game_profiles_name_length_check check(char_length(trim(gaming_name)) between 2 and 40);
alter table public.player_game_profiles add constraint player_game_profiles_bgmi_only_check check(game='BGMI');
create unique index player_game_profiles_unique_game_uid on public.player_game_profiles(game,lower(gaming_uid));