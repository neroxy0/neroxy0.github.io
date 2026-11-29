<?php
declare(strict_types=1);

/* Cyber Quests backend: shared setup (sessions, SQLite, JSON helpers). */

const CQ_MAX_SCORE = 20000;
const CQ_LEVELS    = 5;            // levels 1..5
const CQ_MIN_TIME_MS = [1 => 12000, 2 => 8000, 3 => 8000, 4 => 12000, 5 => 12000];

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

session_set_cookie_params([
    'lifetime' => 60 * 60 * 24 * 30,
    'path'     => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure'   => !empty($_SERVER['HTTPS']),
]);
session_name('cqsid');
session_start();

if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(16));
}

function out(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $message, int $status = 400): never {
    out(['ok' => false, 'error' => $message], $status);
}

function body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function require_post(): void {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('POST required.', 405);
    $sent = $_SERVER['HTTP_X_CQ_TOKEN'] ?? '';
    if (!hash_equals($_SESSION['csrf'], $sent)) fail('Bad session token. Reload the game.', 403);
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;

    // Best practice: set CQ_DB_PATH to a file OUTSIDE the web root (see README).
    $path = getenv('CQ_DB_PATH') ?: __DIR__ . '/../data/cyberquests.sqlite';
    $dir  = dirname($path);
    if (!is_dir($dir)) mkdir($dir, 0750, true);

    $pdo = new PDO('sqlite:' . $path);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

    $pdo->exec('
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE COLLATE NOCASE,
            pass_hash TEXT NOT NULL,
            created_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS saves (
            user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            completed INTEGER NOT NULL DEFAULT 0,
            trust INTEGER NOT NULL DEFAULT 0,
            memory TEXT NOT NULL DEFAULT "{}",
            updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS scores (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            level INTEGER NOT NULL,
            score INTEGER NOT NULL,
            time_ms INTEGER NOT NULL,
            moves INTEGER NOT NULL DEFAULT 0,
            updated_at INTEGER NOT NULL,
            PRIMARY KEY (user_id, level)
        );
        CREATE TABLE IF NOT EXISTS attempts (
            ip TEXT NOT NULL,
            at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_attempts ON attempts(ip, at);
    ');
    return $pdo;
}

function current_user(): ?array {
    if (empty($_SESSION['uid'])) return null;
    $st = db()->prepare('SELECT id, username FROM users WHERE id = ?');
    $st->execute([$_SESSION['uid']]);
    return $st->fetch() ?: null;
}

function require_user(): array {
    $u = current_user();
    if (!$u) fail('Not logged in.', 401);
    return $u;
}

/* Allow at most $limit failed/auth attempts per IP in $window seconds. */
function throttle(int $limit = 10, int $window = 600): void {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $pdo = db();
    $pdo->prepare('DELETE FROM attempts WHERE at < ?')->execute([time() - $window]);
    $st = $pdo->prepare('SELECT COUNT(*) FROM attempts WHERE ip = ? AND at >= ?');
    $st->execute([$ip, time() - $window]);
    if ((int)$st->fetchColumn() >= $limit) fail('Too many attempts. Wait a few minutes.', 429);
    $pdo->prepare('INSERT INTO attempts (ip, at) VALUES (?, ?)')->execute([$ip, time()]);
}
