<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';
require_once __DIR__ . '/../src/StatsBombImporter.php';

if (!isset($argv[1])) {
    fwrite(STDERR, "Usage: php scripts/import_statsbomb.php <StatsBomb data directory>\n");
    fwrite(STDERR, "To download and import the public catalogue, run: python scripts/sync_statsbomb.py\n");
    exit(1);
}
$source = $argv[1];

try {
    $summary = (new StatsBombImporter(app_database()))->importFrom($source);
    echo "StatsBomb import complete\n";
    foreach ($summary as $label => $count) {
        echo str_replace('_', ' ', ucfirst($label)) . ': ' . $count . "\n";
    }
} catch (Throwable $error) {
    fwrite(STDERR, 'Import failed: ' . $error->getMessage() . "\n");
    exit(1);
}
