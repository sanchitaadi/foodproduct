<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — JSON Response & Validation Helpers
 */
declare(strict_types=1);

namespace Floof\Config;

class Response
{
    public static function json(array $data, int $status = 200): never
    {
        http_response_code($status);
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function ok(array $data = [], int $status = 200): never
    {
        self::json(array_merge(['success' => true], $data), $status);
    }

    public static function created(array $data = []): never
    {
        self::ok($data, 201);
    }

    public static function error(string $message, int $status = 400, array $extra = []): never
    {
        self::json(array_merge(['success' => false, 'message' => $message], $extra), $status);
    }

    public static function body(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    public static function slugify(string $text): string
    {
        $slug = strtolower(trim($text));
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
        return trim($slug, '-');
    }

    public static function dispatchMail(string $to, string $subject, string $bodyText): bool
    {
        $fromAddr = Env::get('MAIL_FROM_ADDRESS', 'no-reply@primovafoods.com');
        $fromName = Env::get('MAIL_FROM_NAME', 'Floof by Primova Foods');
        $mode = Env::get('MAIL_MODE', 'mail');

        $logDir = dirname(__DIR__, 2) . '/storage/logs';
        if (!is_dir($logDir)) {
            @mkdir($logDir, 0755, true);
        }
        $logEntry = sprintf(
            "[%s] TO: %s | SUBJECT: %s\n%s\n----------------------------------------\n",
            date('c'),
            $to,
            $subject,
            $bodyText
        );
        @file_put_contents($logDir . '/mail.log', $logEntry, FILE_APPEND);

        if ($mode === 'log') {
            return true;
        }

        $headers = implode("\r\n", [
            "From: {$fromName} <{$fromAddr}>",
            "Reply-To: {$fromAddr}",
            'Content-Type: text/plain; charset=UTF-8',
            'X-Mailer: Floof-Primova-PHP/' . PHP_VERSION,
        ]);

        return @mail($to, $subject, $bodyText, $headers);
    }
}
