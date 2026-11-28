-- Short-lived replay evidence, never store raw tickets.
CREATE TABLE IF NOT EXISTS gobba_consumed_tickets (
 ticket_hash BINARY(32) NOT NULL PRIMARY KEY,
 user_id INT NOT NULL,
 expires_at DATETIME NOT NULL,
 replay_reported TINYINT NOT NULL DEFAULT 0,
 INDEX gobba_consumed_expiry (expires_at)
) ENGINE=InnoDB;
