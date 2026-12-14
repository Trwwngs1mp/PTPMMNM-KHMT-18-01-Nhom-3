<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';
require_once __DIR__ . '/../src/StatsBombImporter.php';

$source = $argv[1] ?? PROJECT_ROOT . '/data/sample';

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
