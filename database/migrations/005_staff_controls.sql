CREATE TABLE IF NOT EXISTS gobba_staff_managers (
 user_id INT NOT NULL PRIMARY KEY,
 CONSTRAINT gobba_manager_staff_fk FOREIGN KEY (user_id) REFERENCES gobba_staff(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS gobba_account_suspensions (
 user_id INT NOT NULL PRIMARY KEY,
 expires_at DATETIME NOT NULL,
 reason VARCHAR(240) NOT NULL,
 CONSTRAINT gobba_suspension_account_fk FOREIGN KEY (user_id) REFERENCES gobba_accounts(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS gobba_staff_actions (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 actor_id INT NOT NULL,
 target_id INT NOT NULL,
 action_type VARCHAR(40) NOT NULL,
 reason VARCHAR(240) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX gobba_action_target (target_id,id)
) ENGINE=InnoDB;
