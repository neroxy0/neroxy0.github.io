<?php
declare(strict_types=1);
require __DIR__ . '/bootstrap.php';

$action = $_GET['action'] ?? '';

switch ($action) {

    /* Who am I + CSRF token + saved progress. Called on every page load. */
    case 'me': {
        $user = current_user();
        $save = null;
        if ($user) {
            $st = db()->prepare('SELECT completed, trust, memory FROM saves WHERE user_id = ?');
            $st->execute([$user['id']]);
            if ($row = $st->fetch()) {
                $save = [
                    'completed' => (int)$row['completed'],
                    'trust'     => (int)$row['trust'],
                    'memory'    => json_decode($row['memory'], true) ?: new stdClass(),
                ];
            }
        }
        out(['ok' => true, 'user' => $user, 'save' => $save, 'token' => $_SESSION['csrf']]);
    }

    case 'register': {
        require_post();
        throttle(8, 600);
        $in = body();
        $username = trim((string)($in['username'] ?? ''));
        $password = (string)($in['password'] ?? '');

        if (!preg_match('/^[A-Za-z0-9_]{3,20}$/', $username)) fail('Agent ID must be 3-20 letters, numbers or underscores.');
        if (strlen($password) < 6 || strlen($password) > 200) fail('Password must be at least 6 characters.');

        try {
            $st = db()->prepare('INSERT INTO users (username, pass_hash, created_at) VALUES (?, ?, ?)');
            $st->execute([$username, password_hash($password, PASSWORD_DEFAULT), time()]);
        } catch (PDOException $e) {
            fail('That Agent ID is already registered.', 409);
        }
        session_regenerate_id(true);
        $_SESSION['uid'] = (int)db()->lastInsertId();
        out(['ok' => true, 'user' => ['id' => $_SESSION['uid'], 'username' => $username], 'token' => $_SESSION['csrf']]);
    }

    case 'login': {
        require_post();
        throttle(10, 600);
        $in = body();
        $st = db()->prepare('SELECT id, username, pass_hash FROM users WHERE username = ?');
        $st->execute([trim((string)($in['username'] ?? ''))]);
        $row = $st->fetch();
        if (!$row || !password_verify((string)($in['password'] ?? ''), $row['pass_hash'])) {
            fail('Wrong Agent ID or password.', 401);
        }
        session_regenerate_id(true);
        $_SESSION['uid'] = (int)$row['id'];
        out(['ok' => true, 'user' => ['id' => (int)$row['id'], 'username' => $row['username']], 'token' => $_SESSION['csrf']]);
    }

    case 'logout': {
        require_post();
        $_SESSION = [];
        session_destroy();
        out(['ok' => true]);
    }

    /* Progress: forward-only chapter count + NULL's memory of the player. */
    case 'save': {
        require_post();
        $user = require_user();
        $in = body();

        $completed = max(0, min(CQ_LEVELS, (int)($in['completed'] ?? 0)));
        $trust     = max(-100, min(100, (int)($in['trust'] ?? 0)));
        $memory    = is_array($in['memory'] ?? null) ? $in['memory'] : [];
        $json      = json_encode($memory, JSON_UNESCAPED_UNICODE);
        if (strlen($json) > 8000) fail('Save too large.');

        $st = db()->prepare('
            INSERT INTO saves (user_id, completed, trust, memory, updated_at)
            VALUES (:u, :c, :t, :m, :now)
            ON CONFLICT(user_id) DO UPDATE SET
                completed = MAX(completed, excluded.completed),
                trust = excluded.trust,
                memory = excluded.memory,
                updated_at = excluded.updated_at
        ');
        // Bind numbers as integers: SQLite compares TEXT and INTEGER differently.
        $st->bindValue(':u', (int)$user['id'], PDO::PARAM_INT);
        $st->bindValue(':c', $completed, PDO::PARAM_INT);
        $st->bindValue(':t', $trust, PDO::PARAM_INT);
        $st->bindValue(':m', $json, PDO::PARAM_STR);
        $st->bindValue(':now', time(), PDO::PARAM_INT);
        $st->execute();

        out(['ok' => true]);
    }

    /* Keeps each player's best score per level. Plausibility-checked, not cheat-proof. */
    case 'score': {
        require_post();
        $user = require_user();
        $in = body();

        $level = (int)($in['level'] ?? 0);
        $score = (int)($in['score'] ?? 0);
        $time  = (int)($in['time_ms'] ?? 0);
        $moves = max(0, min(100000, (int)($in['moves'] ?? 0)));

        if ($level < 1 || $level > CQ_LEVELS) fail('Unknown level.');
        if ($score < 0 || $score > CQ_MAX_SCORE) fail('Score rejected.');
        if ($time < CQ_MIN_TIME_MS[$level]) fail('Score rejected.');

        $st = db()->prepare('
            INSERT INTO scores (user_id, level, score, time_ms, moves, updated_at)
            VALUES (:u, :l, :s, :t, :m, :now)
            ON CONFLICT(user_id, level) DO UPDATE SET
                score = excluded.score, time_ms = excluded.time_ms,
                moves = excluded.moves, updated_at = excluded.updated_at
            WHERE excluded.score > scores.score
        ');
        foreach ([':u' => (int)$user['id'], ':l' => $level, ':s' => $score,
                  ':t' => $time, ':m' => $moves, ':now' => time()] as $k => $v) {
            $st->bindValue($k, $v, PDO::PARAM_INT);
        }
        $st->execute();

        out(['ok' => true]);
    }

    /* level=0 -> overall (sum of best scores); level=1..5 -> that level. */
    case 'leaderboard': {
        $level = (int)($_GET['level'] ?? 0);
        $me = current_user();

        if ($level >= 1 && $level <= CQ_LEVELS) {
            $st = db()->prepare('
                SELECT u.username, s.score, s.time_ms, s.moves
                FROM scores s JOIN users u ON u.id = s.user_id
                WHERE s.level = ? ORDER BY s.score DESC, s.time_ms ASC LIMIT 25');
            $st->execute([$level]);
        } else {
            $st = db()->query('
                SELECT u.username, SUM(s.score) AS score, SUM(s.time_ms) AS time_ms,
                       SUM(s.moves) AS moves, COUNT(*) AS levels
                FROM scores s JOIN users u ON u.id = s.user_id
                GROUP BY s.user_id ORDER BY score DESC, time_ms ASC LIMIT 25');
        }

        $rows = [];
        foreach ($st->fetchAll() as $i => $r) {
            $rows[] = [
                'rank'     => $i + 1,
                'username' => $r['username'],
                'score'    => (int)$r['score'],
                'time_ms'  => (int)$r['time_ms'],
                'moves'    => (int)$r['moves'],
                'levels'   => isset($r['levels']) ? (int)$r['levels'] : null,
                'you'      => $me && strcasecmp($me['username'], $r['username']) === 0,
            ];
        }
        out(['ok' => true, 'level' => $level, 'rows' => $rows]);
    }

    default:
        fail('Unknown action.', 404);
}
