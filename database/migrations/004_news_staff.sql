CREATE TABLE IF NOT EXISTS gobba_staff (
 user_id INT NOT NULL PRIMARY KEY,
 CONSTRAINT gobba_staff_account_fk FOREIGN KEY (user_id) REFERENCES gobba_accounts(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS gobba_news (
 id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 author_id INT NULL,
 title VARCHAR(100) NOT NULL,
 summary VARCHAR(240) NOT NULL,
 article TEXT NOT NULL,
 image_key VARCHAR(20) NOT NULL DEFAULT 'opening',
 published_at DATETIME NULL,
 INDEX gobba_news_published (published_at),
 CONSTRAINT gobba_news_author_fk FOREIGN KEY (author_id) REFERENCES gobba_accounts(user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
