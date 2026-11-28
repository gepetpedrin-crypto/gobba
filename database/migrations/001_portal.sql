-- Portal credentials remain separate from the emulator's legacy password field.
CREATE TABLE IF NOT EXISTS gobba_accounts (
 user_id INT NOT NULL PRIMARY KEY,
 password_hash VARCHAR(255) NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT gobba_accounts_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gobba_sessions (
 token_hash BINARY(32) NOT NULL PRIMARY KEY,
 user_id INT NOT NULL,
 expires_at DATETIME NOT NULL,
 INDEX gobba_sessions_expiry (expires_at),
 CONSTRAINT gobba_sessions_account_fk FOREIGN KEY (user_id) REFERENCES gobba_accounts(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gobba_ticket_leases (
 user_id INT NOT NULL PRIMARY KEY,
 ticket_hash BINARY(32) NOT NULL,
 expires_at DATETIME NOT NULL,
 INDEX gobba_ticket_expiry (expires_at),
 CONSTRAINT gobba_ticket_account_fk FOREIGN KEY (user_id) REFERENCES gobba_accounts(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
