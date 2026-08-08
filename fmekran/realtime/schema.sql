-- FMEkran gercek zamanli sunucu semasi
-- Kurulum:  mysql -u KULLANICI -p VERITABANI < schema.sql

CREATE TABLE IF NOT EXISTS kv (
  `key`       VARCHAR(191) NOT NULL PRIMARY KEY,
  `value`     LONGTEXT     NOT NULL,
  `rev`       BIGINT UNSIGNED NOT NULL DEFAULT 1,
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                          ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ekran canli durumu (WebSocket baglantisi + son heartbeat)
CREATE TABLE IF NOT EXISTS screen_state (
  firm        VARCHAR(64)  NOT NULL,
  screen_id   VARCHAR(64)  NOT NULL,
  online      TINYINT(1)   NOT NULL DEFAULT 0,
  last_seen   DATETIME(3)  NULL,
  ip          VARCHAR(64)  NULL,
  agent       VARCHAR(191) NULL,
  screen_w    INT          NULL,
  screen_h    INT          NULL,
  now_playing VARCHAR(191) NULL,
  app         VARCHAR(64)  NULL,
  PRIMARY KEY (firm, screen_id),
  KEY idx_last_seen (last_seen)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uzaktan gonderilen komutlar (cevrimdisi ekran icin kuyrukta bekler)
CREATE TABLE IF NOT EXISTS commands (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  firm        VARCHAR(64)  NOT NULL,
  screen_id   VARCHAR(64)  NOT NULL,
  action      VARCHAR(32)  NOT NULL,
  payload     TEXT         NULL,
  created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  delivered_at DATETIME(3) NULL,
  KEY idx_pending (firm, screen_id, delivered_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Oynatma gunlugu (raporlar icin)
CREATE TABLE IF NOT EXISTS play_log (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  firm       VARCHAR(64)  NOT NULL,
  screen_id  VARCHAR(64)  NOT NULL,
  item       VARCHAR(191) NOT NULL,
  kind       VARCHAR(32)  NULL,
  at         DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_firm_at (firm, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
