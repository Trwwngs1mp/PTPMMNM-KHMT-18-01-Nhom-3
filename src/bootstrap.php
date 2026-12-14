<?php
declare(strict_types=1);

const PROJECT_ROOT = __DIR__ . '/..';

function app_database(): PDO
{
    static $database = null;
    if ($database instanceof PDO) {
        return $database;
    }

    $storage = PROJECT_ROOT . '/storage';
    if (!is_dir($storage) && !mkdir($storage, 0775, true) && !is_dir($storage)) {
        throw new RuntimeException('Could not create the storage directory.');
    }

    $database = new PDO('sqlite:' . $storage . '/demo.sqlite');
    $database->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $database->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $database->exec('PRAGMA foreign_keys = ON');

    $schema = file_get_contents(PROJECT_ROOT . '/database/schema.sql');
    if ($schema === false) {
        throw new RuntimeException('Could not read the database schema.');
    }
    foreach (array_filter(array_map('trim', explode(';', $schema))) as $statement) {
        $database->exec($statement);
    }

    return $database;
}

function json_response(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
