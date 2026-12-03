<?php
declare(strict_types=1);

function start_admin_session(): void
{
  if (session_status() === PHP_SESSION_ACTIVE) {
    return;
  }

  $https = (!empty($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off")
    || (isset($_SERVER["SERVER_PORT"]) && (int)$_SERVER["SERVER_PORT"] === 443)
    || (isset($_SERVER["HTTP_X_FORWARDED_PROTO"]) && strtolower((string)$_SERVER["HTTP_X_FORWARDED_PROTO"]) === "https");

  session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => $https,
    "httponly" => true,
    "samesite" => "Lax",
  ]);
  ini_set("session.use_strict_mode", "1");
  ini_set("session.use_only_cookies", "1");
  session_start();
}
