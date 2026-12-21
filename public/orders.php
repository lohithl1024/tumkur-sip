<?php
require __DIR__.'/../db.php';
header('Content-Type: application/json');
function reject(int $code): never {
    http_response_code($code);
    exit('{"error":"Order unavailable"}');
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') reject(405);
if (explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0] !== 'application/json') reject(415);
$data = json_decode(file_get_contents('php://input', false, null, 0, 8192), true);
$name = $data['customer'] ?? null;
$phone = $data['phone'] ?? null;
$bag = $data['bag'] ?? null;
if (!is_string($name) || trim($name) === '' || mb_strlen($name) > 80 ||
    !is_string($phone) || !preg_match('/^[6-9][0-9]{9}$/D', $phone) ||
    !is_array($bag) || !$bag) reject(422);

// Keep a snapshot of each sale even if menu prices change later.
$menu = json_decode(file_get_contents(__DIR__.'/menu.json'), true);
$total = 0;
foreach ($bag as $id => $quantity) {
    if (!isset($menu[$id]) || !is_int($quantity) || $quantity < 1 || $quantity > 20) reject(422);
    [$product, $price] = $menu[$id];
    $total += $price * $quantity;
    $items[] = "$quantity × $product (₹$price each)";
}
if (($data['total'] ?? null) !== $total) reject(409);
try {
    $db = database();
    $db->prepare('INSERT INTO orders (customer,phone,items,total) VALUES (?,?,?,?)')
       ->execute([trim($name),$phone,implode(', ', $items),$total]);
    http_response_code(201);
    echo json_encode(['id'=>(int)$db->lastInsertId()]);
} catch (PDOException $error) {
    reject(503);
}
