<?php

declare(strict_types=1);

ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
error_reporting(E_ALL);

/*
 * SMTPのパスワードやトークンは、このファイルに書かないこと（Gitで公開されるため）。
 * サーバー上の config.php にだけ設定する。項目は config.sample.php を参照。
 */
const MAIL_API_TOKEN_MIN_LENGTH = 32;

// トークンを確認できたリクエストにだけ、エラーの詳細やデバッグ情報を返す。
$isAuthorized = false;

ob_start();

function api_error_log(string $message): void
{
    error_log('COPA ALMA mail API: ' . $message);
}

function json_response(int $statusCode, array $payload): void
{
    if (ob_get_level() > 0) {
        ob_clean();
    }

    http_response_code($statusCode);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fatal_json_response(array $error): void
{
    $message = isset($error['message']) ? (string) $error['message'] : 'Unknown PHP error.';
    $file = isset($error['file']) ? (string) $error['file'] : null;
    $line = isset($error['line']) ? (int) $error['line'] : null;

    api_error_log('fatal error: ' . $message . ($file ? ' in ' . $file . ':' . $line : ''));

    if (!$GLOBALS['isAuthorized']) {
        json_response(500, ['success' => false, 'error' => 'Internal server error.']);
    }

    json_response(500, [
        'success' => false,
        'error' => 'PHP fatal error: ' . $message,
        'debug' => [
            'type' => isset($error['type']) ? $error['type'] : null,
            'file' => $file,
            'line' => $line,
            'phpVersion' => PHP_VERSION,
        ],
    ]);
}

register_shutdown_function(function (): void {
    $error = error_get_last();
    if ($error === null) {
        return;
    }

    $fatalTypes = [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR];
    if (in_array($error['type'], $fatalTypes, true)) {
        fatal_json_response($error);
    }
});

set_error_handler(function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }

    throw new ErrorException($message, 0, $severity, $file, $line);
});

function config_value(array $config, string $key, ?string $default = null): ?string
{
    if (array_key_exists($key, $config) && $config[$key] !== '') {
        return is_array($config[$key]) ? null : (string) $config[$key];
    }

    $value = getenv($key);
    return $value === false || $value === '' ? $default : $value;
}

function debug_enabled(array $config): bool
{
    if (!$GLOBALS['isAuthorized']) {
        return false;
    }

    $value = config_value($config, 'MAIL_API_DEBUG', 'false');
    return $value === '1' || strtolower((string) $value) === 'true' || ($_GET['debug'] ?? '') === '1';
}

function mask_value(?string $value): ?string
{
    if ($value === null || $value === '') {
        return $value;
    }

    if (strlen($value) <= 6) {
        return '***';
    }

    return substr($value, 0, 3) . '***' . substr($value, -3);
}

function debug_context(array $config, array $extra = []): array
{
    return array_merge([
        'method' => $_SERVER['REQUEST_METHOD'] ?? null,
        'contentType' => $_SERVER['CONTENT_TYPE'] ?? null,
        'smtpHost' => config_value($config, 'SMTP_HOST'),
        'smtpPort' => config_value($config, 'SMTP_PORT', '587'),
        'smtpUser' => mask_value(config_value($config, 'SMTP_USER')),
        'fromAddress' => config_value($config, 'MAIL_FROM_ADDRESS'),
        'hasSmtpPassword' => config_value($config, 'SMTP_PASSWORD') !== null,
        'phpVersion' => PHP_VERSION,
    ], $extra);
}

function debug_response(int $statusCode, array $payload, array $config, array $extra = []): void
{
    if (debug_enabled($config)) {
        $payload['debug'] = debug_context($config, $extra);
    }

    json_response($statusCode, $payload);
}

function allowed_origins(array $config): array
{
    if (isset($config['CORS_ALLOWED_ORIGINS']) && is_array($config['CORS_ALLOWED_ORIGINS'])) {
        return array_values(array_filter($config['CORS_ALLOWED_ORIGINS'], 'is_string'));
    }

    $origins = config_value($config, 'CORS_ALLOWED_ORIGINS', 'https://copa-alma.com');
    return array_map('trim', explode(',', $origins ?? ''));
}

function string_starts_with(string $value, string $prefix): bool
{
    return $prefix === '' || substr($value, 0, strlen($prefix)) === $prefix;
}

function string_ends_with(string $value, string $suffix): bool
{
    return $suffix === '' || substr($value, -strlen($suffix)) === $suffix;
}

function is_origin_allowed(string $origin, array $allowedOrigins): bool
{
    foreach ($allowedOrigins as $allowedOrigin) {
        if ($origin === $allowedOrigin) {
            return true;
        }

        if (string_starts_with($allowedOrigin, 'https://*.')) {
            $suffix = substr($allowedOrigin, strlen('https://*'));
            if (string_starts_with($origin, 'https://') && string_ends_with($origin, $suffix)) {
                return true;
            }
        }
    }

    return false;
}

try {
    $config = [];
    $configPath = __DIR__ . '/config.php';
    if (is_file($configPath)) {
        $loadedConfig = require $configPath;
        if (is_array($loadedConfig)) {
            $config = $loadedConfig;
        }
    }

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowedOrigins = allowed_origins($config);
    if ($origin !== '' && is_origin_allowed($origin, $allowedOrigins)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
    }
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Mail-Api-Token');
    header('Access-Control-Max-Age: 86400');

    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        json_response(200, ['success' => true]);
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        debug_response(405, [
            'success' => false,
            'error' => 'Method not allowed.',
        ], $config);
    }

    // Authorization ヘッダーは共用サーバーで PHP に渡らないことがあるため、専用のヘッダーを使う。
    $expectedToken = (string) config_value($config, 'PHP_MAIL_API_TOKEN', '');
    if (strlen($expectedToken) < MAIL_API_TOKEN_MIN_LENGTH) {
        api_error_log('PHP_MAIL_API_TOKEN is missing or too short in config.php.');
        json_response(503, [
            'success' => false,
            'error' => 'Mail API token is not configured.',
        ]);
    }

    if (!hash_equals($expectedToken, (string) ($_SERVER['HTTP_X_MAIL_API_TOKEN'] ?? ''))) {
        json_response(401, [
            'success' => false,
            'error' => 'Unauthorized.',
        ]);
    }

    $isAuthorized = true;

    $autoloadPath = __DIR__ . '/vendor/autoload.php';
    if (!is_file($autoloadPath)) {
        throw new RuntimeException('PHPMailer autoload.php was not found: ' . $autoloadPath);
    }

    require $autoloadPath;

    $rawBody = file_get_contents('php://input');
    $payload = json_decode($rawBody === false ? '' : $rawBody, true);

    if (!is_array($payload)) {
        debug_response(400, [
            'success' => false,
            'error' => 'Invalid JSON body.',
        ], $config, [
            'rawBodyLength' => $rawBody === false ? null : strlen($rawBody),
            'jsonError' => json_last_error_msg(),
        ]);
    }

    $to = trim((string) ($payload['to'] ?? ''));
    $subject = trim((string) ($payload['subject'] ?? ''));
    $html = (string) ($payload['html'] ?? '');
    $text = (string) ($payload['text'] ?? '');

    if ($to === '' || $subject === '' || $html === '' || $text === '') {
        debug_response(400, [
            'success' => false,
            'error' => 'Required fields: to, subject, html, text.',
        ], $config, [
            'receivedKeys' => array_keys($payload),
        ]);
    }

    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        debug_response(400, [
            'success' => false,
            'error' => 'Invalid recipient email address.',
        ], $config, [
            'recipient' => $to,
        ]);
    }

    $requiredKeys = [
        'SMTP_HOST',
        'SMTP_PORT',
        'SMTP_USER',
        'SMTP_PASSWORD',
        'MAIL_FROM_ADDRESS',
    ];

    $missingKeys = [];
    foreach ($requiredKeys as $key) {
        if (!config_value($config, $key)) {
            $missingKeys[] = $key;
        }
    }

    if ($missingKeys !== []) {
        debug_response(500, [
            'success' => false,
            'error' => 'SMTP configuration is incomplete: ' . implode(', ', $missingKeys),
        ], $config, [
            'missingKeys' => $missingKeys,
        ]);
    }

    $fromAddress = (string) config_value($config, 'MAIL_FROM_ADDRESS');
    if (!filter_var($fromAddress, FILTER_VALIDATE_EMAIL)) {
        debug_response(500, [
            'success' => false,
            'error' => 'MAIL_FROM_ADDRESS is invalid.',
        ], $config);
    }

    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = (string) config_value($config, 'SMTP_HOST');
    $mail->Port = (int) config_value($config, 'SMTP_PORT', '587');
    $mail->SMTPAuth = true;
    $mail->Username = (string) config_value($config, 'SMTP_USER');
    $mail->Password = (string) config_value($config, 'SMTP_PASSWORD');
    $mail->SMTPSecure = $mail->Port === 465
        ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS
        : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;

    $mail->CharSet = 'UTF-8';
    $mail->Encoding = 'base64';
    $mail->setFrom($fromAddress, config_value($config, 'MAIL_FROM_NAME', 'COPA ALMA') ?? 'COPA ALMA');
    $mail->addAddress($to);
    $mail->Subject = $subject;
    $mail->isHTML(true);
    $mail->Body = $html;
    $mail->AltBody = $text;

    $mail->send();

    json_response(200, ['success' => true]);
} catch (Throwable $error) {
    api_error_log(get_class($error) . ': ' . $error->getMessage() . ' in ' . $error->getFile() . ':' . $error->getLine());

    $payload = [
        'success' => false,
        'error' => $isAuthorized ? $error->getMessage() : 'Internal server error.',
    ];

    if (isset($config) && is_array($config) && debug_enabled($config)) {
        $payload['debug'] = debug_context($config, [
            'exception' => get_class($error),
            'file' => $error->getFile(),
            'line' => $error->getLine(),
            'trace' => $error->getTraceAsString(),
        ]);
    }

    json_response(500, $payload);
}
