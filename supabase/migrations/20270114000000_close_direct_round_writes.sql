-- Apply this only after the version that saves through the server has been live
-- for a week. Older open tabs still write rounds directly, and this stops them.
--
-- Rounds now reach these tables only through the save functions, which check
-- each guess. Players can still read their own rounds.
drop policy "Users can insert their own saltong_user_rounds"
  on public."saltong-user-rounds";
drop policy "Users can update their own saltong_user_rounds"
  on public."saltong-user-rounds";
drop policy "Users can insert their own saltong_hex_user_rounds"
  on public."saltong-hex-user-rounds";
drop policy "Users can update their own saltong_hex_user_rounds"
  on public."saltong-hex-user-rounds";

revoke insert, update on
  public."saltong-user-rounds",
  public."saltong-hex-user-rounds"
from authenticated;
