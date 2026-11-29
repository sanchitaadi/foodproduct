<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — cPanel 1-Click Setup & Database Installer
 * Security Warning: Delete or restrict this file immediately after completing setup!
 */
declare(strict_types=1);

$checks = [
    'PHP 8.2+' => version_compare(PHP_VERSION, '8.2.0', '>='),
    'PDO MySQL (pdo_mysql)' => extension_loaded('pdo') && extension_loaded('pdo_mysql'),
    'OpenSSL (openssl)' => extension_loaded('openssl'),
    'Multibyte String (mbstring)' => extension_loaded('mbstring'),
    'Fileinfo (fileinfo)' => extension_loaded('fileinfo'),
    'JSON (json)' => extension_loaded('json'),
    'Uploads dir writable' => is_writable(__DIR__ . '/storage/uploads') || is_writable(__DIR__ . '/storage'),
    'Logs dir writable' => is_writable(__DIR__ . '/storage/logs') || is_writable(__DIR__ . '/storage'),
];

$envPath = __DIR__ . '/.env';
$dbHost = trim((string)($_POST['db_host'] ?? 'localhost'));
$dbPort = trim((string)($_POST['db_port'] ?? '3306'));
$dbName = trim((string)($_POST['db_name'] ?? ''));
$dbUser = trim((string)($_POST['db_user'] ?? ''));
$dbPass = (string)($_POST['db_pass'] ?? '');
$siteUrl = rtrim(trim((string)($_POST['site_url'] ?? 'https://' . ($_SERVER['HTTP_HOST'] ?? 'primovafoods.com'))), '/');
$adminPass = (string)($_POST['admin_password'] ?? '');

$message = null;
$messageType = null;
$details = [];

/**
 * Splits a multi-statement MySQL/MariaDB SQL file cleanly outside string literals and comments.
 */
function splitSqlStatements(string $sql): array
{
    $statements = [];
    $buffer = '';
    $len = strlen($sql);
    $inSingle = false;
    $inDouble = false;
    $inBacktick = false;
    $inLineComment = false;
    $inBlockComment = false;

    for ($i = 0; $i < $len; $i++) {
        $ch = $sql[$i];
        $next = $i + 1 < $len ? $sql[$i + 1] : '';

        if ($inLineComment) {
            if ($ch === "\n") {
                $inLineComment = false;
            }
            continue;
        }
        if ($inBlockComment) {
            if ($ch === '*' && $next === '/') {
                $inBlockComment = false;
                $i++;
            }
            continue;
        }

        if (!$inSingle && !$inDouble && !$inBacktick) {
            if ($ch === '-' && $next === '-' && ($i + 2 >= $len || $sql[$i + 2] === ' ' || $sql[$i + 2] === "\t" || $sql[$i + 2] === "\r" || $sql[$i + 2] === "\n")) {
                $inLineComment = true;
                $i++;
                continue;
            }
            if ($ch === '#') {
                $inLineComment = true;
                continue;
            }
            if ($ch === '/' && $next === '*') {
                $inBlockComment = true;
                $i++;
                continue;
            }
        }

        $buffer .= $ch;

        if ($ch === '\\' && ($inSingle || $inDouble) && $i + 1 < $len) {
            $buffer .= $sql[$i + 1];
            $i++;
            continue;
        }
        if ($ch === "'" && !$inDouble && !$inBacktick) {
            $inSingle = !$inSingle;
        } elseif ($ch === '"' && !$inSingle && !$inBacktick) {
            $inDouble = !$inDouble;
        } elseif ($ch === '`' && !$inSingle && !$inDouble) {
            $inBacktick = !$inBacktick;
        } elseif ($ch === ';' && !$inSingle && !$inDouble && !$inBacktick) {
            $stmt = trim($buffer);
            if ($stmt !== '' && $stmt !== ';') {
                $statements[] = $stmt;
            }
            $buffer = '';
        }
    }

    $tail = trim($buffer);
    if ($tail !== '') {
        $statements[] = $tail;
    }

    return $statements;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['run_setup'])) {
    if ($dbName === '' || $dbUser === '') {
        $message = 'Database Name and Database Username are required.';
        $messageType = 'error';
    } else {
        try {
            $dsn = "mysql:host={$dbHost};port={$dbPort};dbname={$dbName};charset=utf8mb4";
            $pdo = new PDO($dsn, $dbUser, $dbPass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");

            $sqlFile = __DIR__ . '/database/database.sql';
            if (!is_file($sqlFile)) {
                throw new RuntimeException("SQL file missing at backend/database/database.sql.");
            }

            $sqlRaw = file_get_contents($sqlFile);
            if ($sqlRaw === false) {
                throw new RuntimeException("Unable to read database/database.sql.");
            }

            $statements = splitSqlStatements($sqlRaw);
            $executed = 0;
            foreach ($statements as $stmt) {
                $pdo->exec($stmt);
                $executed++;
            }
            $details[] = "Executed {$executed} SQL schema & seed statements cleanly.";

            if ($adminPass !== '') {
                if (strlen($adminPass) < 10) {
                    throw new RuntimeException('Custom Super Admin password must be at least 10 characters.');
                }
                $newHash = password_hash($adminPass, PASSWORD_BCRYPT);
                $upd = $pdo->prepare("UPDATE users SET password_hash = :hash WHERE email = 'admin@primovafoods.com' LIMIT 1");
                $upd->execute([':hash' => $newHash]);
                $details[] = 'Updated Super Admin (admin@primovafoods.com) password hash.';
            }

            // Write .env cleanly
            $appSecret = bin2hex(random_bytes(32));
            $escapedPass = str_replace('"', '\\"', $dbPass);
            $envContent = "# FLOOF(TM) BY M/S PRIMOVA FOODS — PRODUCTION ENV\n"
                . "APP_NAME=\"Floof by M/s Primova Foods\"\n"
                . "APP_ENV=production\n"
                . "APP_URL={$siteUrl}\n"
                . "FRONTEND_URL={$siteUrl}\n"
                . "ALLOWED_ORIGINS={$siteUrl},https://www." . preg_replace('#^https?://(www\.)?#i', '', $siteUrl) . "\n"
                . "DB_HOST={$dbHost}\n"
                . "DB_PORT={$dbPort}\n"
                . "DB_NAME={$dbName}\n"
                . "DB_USER={$dbUser}\n"
                . "DB_PASS=\"{$escapedPass}\"\n"
                . "APP_SECRET={$appSecret}\n"
                . "MAIL_TO_ENQUIRIES=primovafoods@gmail.com\n"
                . "MAIL_FROM_ADDRESS=no-reply@" . preg_replace('#^https?://(www\.)?#i', '', $siteUrl) . "\n"
                . "MAIL_FROM_NAME=\"Floof by Primova Foods\"\n"
                . "MAIL_MODE=mail\n";

            if (@file_put_contents($envPath, $envContent) !== false) {
                @chmod($envPath, 0600);
                $details[] = 'Generated backend/.env with unique 64-char APP_SECRET.';
            } else {
                $details[] = 'Could not write backend/.env automatically; copy .env.example to .env manually.';
            }

            @mkdir(__DIR__ . '/storage/uploads', 0755, true);
            @mkdir(__DIR__ . '/storage/logs', 0755, true);

            $message = 'Floof™ by M/s Primova Foods backend setup completed! Delete cpanel_setup.php immediately for security.';
            $messageType = 'success';
        } catch (Throwable $e) {
            $message = 'Setup error: ' . $e->getMessage();
            $messageType = 'error';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Floof™ by Primova Foods — cPanel Setup</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #FFF1D2; color: #38241E; margin: 0; padding: 32px 16px; }
    .card { max-width: 680px; margin: 0 auto; background: #FFFFFF; border: 3px solid #38241E; border-radius: 24px; padding: 32px; box-shadow: 8px 8px 0 #38241E; }
    .pill { display: inline-block; background: #4E1234; color: #FFF1D2; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; padding: 6px 12px; border-radius: 999px; margin-bottom: 12px; }
    h1 { font-size: 28px; margin: 0 0 8px; color: #4E1234; }
    p.sub { margin: 0 0 20px; font-size: 14px; color: #5C4038; line-height: 1.5; }
    .checks { background: #FFF8E8; border: 2px solid #38241E; border-radius: 16px; padding: 14px 18px; margin-bottom: 22px; }
    .row { display: flex; justify-content: space-between; font-size: 13px; padding: 6px 0; border-bottom: 1px dashed rgba(56,36,30,0.2); }
    .row:last-child { border-bottom: none; }
    .ok { color: #166534; font-weight: 700; }
    .bad { color: #B91C1C; font-weight: 700; }
    .field { margin-bottom: 14px; }
    label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.04em; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 2px solid #38241E; border-radius: 10px; font-size: 14px; background: #FFFDF8; color: #38241E; }
    button { width: 100%; margin-top: 10px; background: #E94B35; color: #FFF1D2; border: 2px solid #38241E; box-shadow: 4px 4px 0 #38241E; border-radius: 12px; padding: 14px; font-size: 14px; font-weight: 800; text-transform: uppercase; cursor: pointer; }
    button:hover { background: #F28C28; color: #38241E; }
    .msg { padding: 14px 16px; border-radius: 12px; font-size: 14px; font-weight: 600; margin-bottom: 18px; border: 2px solid #38241E; }
    .msg-success { background: #DCFCE7; color: #14532D; }
    .msg-error { background: #FEE2E2; color: #7F1D1D; }
    .warn { background: #FEF3C7; border: 2px solid #38241E; border-radius: 12px; padding: 12px 14px; font-size: 12px; margin-top: 16px; }
    ul { margin: 8px 0 0 18px; padding: 0; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="pill">Floof™ by M/s Primova Foods</div>
    <h1>cPanel Backend & Database Installer</h1>
    <p class="sub">Validates PHP 8.2+ extensions, imports the 34-table Floof™ schema & approved client catalogue seed, and writes your production <code>.env</code>.</p>

    <div class="checks">
      <?php foreach ($checks as $label => $passed): ?>
        <div class="row">
          <span><?= htmlspecialchars($label) ?></span>
          <span class="<?= $passed ? 'ok' : 'bad' ?>"><?= $passed ? 'READY' : 'CHECK REQUIRED' ?></span>
        </div>
      <?php endforeach; ?>
    </div>

    <?php if ($message !== null): ?>
      <div class="msg msg-<?= htmlspecialchars((string)$messageType) ?>">
        <?= htmlspecialchars($message) ?>
        <?php if (!empty($details)): ?>
          <ul>
            <?php foreach ($details as $d): ?>
              <li><?= htmlspecialchars($d) ?></li>
            <?php endforeach; ?>
          </ul>
        <?php endif; ?>
      </div>
    <?php endif; ?>

    <form method="POST">
      <div class="field"><label>Website URL (Frontend Origin)</label><input type="text" name="site_url" value="<?= htmlspecialchars($siteUrl) ?>" required /></div>
      <div class="field"><label>MySQL Host</label><input type="text" name="db_host" value="<?= htmlspecialchars($dbHost) ?>" required /></div>
      <div class="field"><label>MySQL Port</label><input type="text" name="db_port" value="<?= htmlspecialchars($dbPort) ?>" required /></div>
      <div class="field"><label>MySQL Database Name</label><input type="text" name="db_name" value="<?= htmlspecialchars($dbName) ?>" placeholder="cpaneluser_floof_primova" required /></div>
      <div class="field"><label>MySQL Username</label><input type="text" name="db_user" value="<?= htmlspecialchars($dbUser) ?>" placeholder="cpaneluser_floofuser" required /></div>
      <div class="field"><label>MySQL Password</label><input type="password" name="db_pass" value="<?= htmlspecialchars($dbPass) ?>" /></div>
      <div class="field"><label>Set New Super Admin Password (optional, min 10 chars)</label><input type="password" name="admin_password" placeholder="Leave blank to keep seeded initial password" /></div>
      <button type="submit" name="run_setup" value="1">Import Schema, Seed Catalogue & Generate .env</button>
    </form>

    <div class="warn">
      <strong>Security Reminder:</strong> Immediately delete <code>cpanel_setup.php</code> from cPanel File Manager once installation succeeds. Ensure <code>APP_ENV=production</code> and rotate the seeded Super Admin password in Admin → Staff &amp; Permissions.
    </div>
  </div>
</body>
</html>
