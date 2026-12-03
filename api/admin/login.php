<?php
declare(strict_types=1);

header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store");

if (($_SERVER["REQUEST_METHOD"] ?? "GET") !== "POST") {
  http_response_code(405);
  echo json_encode(["error" => "Method not allowed"]);
  exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw ?: "{}", true);
$username = (string)($data["username"] ?? "");
$password = (string)($data["password"] ?? "");

if ($username === "" || $password === "" || strlen($username) > 64 || strlen($password) > 200) {
  http_response_code(400);
  echo json_encode(["error" => "Missing username or password"]);
  exit;
}

$ip = (string)($_SERVER["REMOTE_ADDR"] ?? "unknown");
if (login_is_limited($ip)) {
  http_response_code(429);
  echo json_encode(["error" => "Too many attempts. Try again later."]);
  exit;
}

/** @var PDO $pdo */
$pdo = require __DIR__ . "/../db.php";

$stmt = $pdo->prepare("SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1");
$stmt->execute([$username]);
$admin = $stmt->fetch();

$hash = is_array($admin) ? (string)$admin["password_hash"] : "";
$isModern = $hash !== "" && $hash[0] === '$';
if ($isModern) {
  $ok = password_verify($password, $hash);
} elseif ($hash !== "") {
  $ok = hash_equals($hash, hash("sha256", $password));
} else {
  password_verify($password, '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG');
  $ok = false;
}

if (!$ok || !is_array($admin)) {
  login_record_failure($ip);
  http_response_code(401);
  echo json_encode(["error" => "Invalid credentials"]);
  exit;
}

if (!$isModern) {
  $upgraded = password_hash($password, PASSWORD_DEFAULT);
  $update = $pdo->prepare("UPDATE admins SET password_hash = ? WHERE id = ?");
  $update->execute([$upgraded, (int)$admin["id"]]);
}

require __DIR__ . "/../session.php";
start_admin_session();
session_regenerate_id(true);
$_SESSION["admin_id"] = (int)$admin["id"];
$_SESSION["admin_username"] = (string)$admin["username"];
login_clear($ip);

echo json_encode(["ok" => true, "username" => (string)$admin["username"]]);

function login_throttle_file(string $ip): string
{
  $dir = sys_get_temp_dir() . "/visora-login";
  if (!is_dir($dir)) {
    @mkdir($dir, 0700, true);
  }
  return $dir . "/" . hash("sha256", $ip);
}

function login_failures(string $ip): array
{
  $path = login_throttle_file($ip);
  if (!is_file($path)) {
    return [];
  }
  $data = json_decode((string)file_get_contents($path), true);
  $fails = is_array($data) && isset($data["fails"]) && is_array($data["fails"]) ? $data["fails"] : [];
  $now = time();
  return array_values(array_filter($fails, static function ($stamp) use ($now) {
    return $now - (int)$stamp < 900;
  }));
}

function login_is_limited(string $ip): bool
{
  return count(login_failures($ip)) >= 8;
}

function login_record_failure(string $ip): void
{
  $fails = login_failures($ip);
  $fails[] = time();
  @file_put_contents(login_throttle_file($ip), json_encode(["fails" => $fails]), LOCK_EX);
}

function login_clear(string $ip): void
{
  $path = login_throttle_file($ip);
  if (is_file($path)) {
    @unlink($path);
  }
}

