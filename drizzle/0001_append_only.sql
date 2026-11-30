-- Attendance events are evidence. The application never updates or deletes them, and the
-- database refuses to as well, so a bug, a compromised admin account or a hand-run SQL
-- statement can't quietly rewrite history. Corrections are new events.
CREATE OR REPLACE FUNCTION upasthiti_reject_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'attendance_events is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER attendance_events_no_update_delete
  BEFORE UPDATE OR DELETE ON attendance_events
  FOR EACH ROW EXECUTE FUNCTION upasthiti_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER attendance_events_no_truncate
  BEFORE TRUNCATE ON attendance_events
  FOR EACH STATEMENT EXECUTE FUNCTION upasthiti_reject_mutation();
--> statement-breakpoint
-- Each new event must link to the one before it. The database can't recompute our
-- canonical-JSON hash, but it can refuse a row that skips a position or points at the wrong parent.
CREATE OR REPLACE FUNCTION upasthiti_check_link() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  parent text;
BEGIN
  IF NEW.seq = 1 THEN
    IF NEW.prev_hash <> repeat('0', 64) THEN
      RAISE EXCEPTION 'first event of session % must start from the genesis hash', NEW.session_id;
    END IF;
    RETURN NEW;
  END IF;
  SELECT hash INTO parent FROM attendance_events WHERE session_id = NEW.session_id AND seq = NEW.seq - 1;
  IF parent IS NULL OR parent <> NEW.prev_hash THEN
    RAISE EXCEPTION 'event %/% does not link to the previous event', NEW.session_id, NEW.seq;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER attendance_events_link
  BEFORE INSERT ON attendance_events
  FOR EACH ROW EXECUTE FUNCTION upasthiti_check_link();
--> statement-breakpoint
ALTER TABLE attendance_events
  ADD CONSTRAINT attendance_events_hash_format
  CHECK (hash ~ '^[0-9a-f]{64}$' AND prev_hash ~ '^[0-9a-f]{64}$' AND seq >= 1);
