<?php
require __DIR__.'/../db.php';
session_start(['cookie_httponly'=>true,'cookie_samesite'=>'Strict','cookie_secure'=>!empty($_SERVER['HTTPS']),'use_strict_mode'=>true]);
function escape($value) { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); }
$states = ['Received','Preparing','Ready','Collected','Cancelled'];
$_SESSION['token'] ??= bin2hex(random_bytes(32));
$token = $_SESSION['token'];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!hash_equals($token, $_POST['token'] ?? '')) exit('Please refresh.');
    if (isset($_POST['logout'])) {
        session_destroy();
    } elseif (empty($_SESSION['admin'])) {
        if (password_verify($_POST['password'] ?? '', getenv('SIP_ADMIN_HASH') ?: '')) {
            session_regenerate_id(true);
            $_SESSION['admin'] = true;
            unset($_SESSION['token']);
        } else {
            $_SESSION['error'] = 'Sign-in failed.';
        }
    } elseif (in_array($_POST['status'] ?? '', $states, true)) {
        database()->prepare('UPDATE orders SET status=? WHERE id=?')->execute([$_POST['status'],(int)$_POST['id']]);
    }
    header('Location: admin.php',true,303);
    exit;
}
?>
<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pickup orders | Tumkur’s Sip</title>
<link rel="stylesheet" href="assets/fonts.css"><link rel="stylesheet" href="style.css">
<main class="block">
<a class="label" href="./">Tumkur’s Sip</a><h2>Pickup orders</h2>
<form method="post"><input type="hidden" name="token" value="<?= $token ?>">
<?php if (empty($_SESSION['admin'])): ?>
<label>Admin password<input required type="password" name="password"></label>
<p><?= escape($_SESSION['error'] ?? '') ?></p><?php unset($_SESSION['error']); ?>
<button class="btn">Sign in</button></form>
<?php else: ?>
<button name="logout" class="link">Sign out</button></form>
<?php
$orders = database()->query('SELECT * FROM orders ORDER BY id DESC');
if (!$orders->rowCount()) echo '<p>No pickup orders yet.</p>';
foreach ($orders as $order): ?>
<hr><h3>#<?= $order['id'] ?> · <?= escape($order['customer']) ?> · ₹<?= $order['total'] ?></h3>
<p><?= escape($order['phone']) ?> · <?= escape($order['created_at']) ?><br><?= escape($order['items']) ?></p>
<form method="post">
<input type="hidden" name="token" value="<?= $token ?>">
<input type="hidden" name="id" value="<?= $order['id'] ?>">
<label>Status<select name="status">
<?php foreach ($states as $state): ?>
<option <?= $state === $order['status'] ? 'selected' : '' ?>><?= $state ?></option>
<?php endforeach; ?>
</select></label><button class="btn">Update order</button></form>
<?php endforeach; endif; ?>
</main></html>
