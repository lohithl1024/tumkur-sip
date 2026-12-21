<?php
function database(): PDO {
    return new PDO(getenv('SIP_DSN') ?: 'mysql:host=localhost;dbname=tumkur_sip;charset=utf8mb4',
        getenv('SIP_USER') ?: 'root', getenv('SIP_PASSWORD') ?: '',
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]);
}
