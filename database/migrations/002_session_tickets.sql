-- Existing short-lived tickets are intentionally invalidated by the new consumer.
ALTER TABLE gobba_ticket_leases ADD COLUMN IF NOT EXISTS session_hash BINARY(32) NULL;
CREATE TABLE IF NOT EXISTS gobba_access_events (
 id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 user_id INT NOT NULL,
 event_type VARCHAR(40) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX gobba_access_user_time (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
