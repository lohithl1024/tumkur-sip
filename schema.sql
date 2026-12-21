CREATE DATABASE IF NOT EXISTS tumkur_sip CHARACTER SET utf8mb4;
USE tumkur_sip;
CREATE TABLE IF NOT EXISTS orders (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 customer VARCHAR(80) NOT NULL,
 phone CHAR(10) NOT NULL,
 items TEXT NOT NULL,
 total INT UNSIGNED NOT NULL,
 status ENUM('Received','Preparing','Ready','Collected','Cancelled') DEFAULT 'Received',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
