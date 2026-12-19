<?php
declare(strict_types=1);

require_once __DIR__ . '/../src/bootstrap.php';
require_once __DIR__ . '/../src/StatsBombRepository.php';

function requested_year(): ?int
{
    $value = $_GET['year'] ?? '';
    if ($value === '') {
        return null;
    }
    $year = filter_var($value, FILTER_VALIDATE_INT);
    if ($year === false || $year < 1800 || $year > 2100) {
        json_response(['error' => 'Choose a valid calendar year.'], 400);
    }
    return (int) $year;
}

function request_predictions(array $shots): array
{
    $eligible = array_values(array_filter(
        $shots,
        static fn (array $shot): bool => $shot['location_status'] === 'valid' && $shot['period'] !== 5
    ));
    if ($eligible === []) {
        return [[], 'no_valid_shots', null];
    }

    $features = array_map(static fn (array $shot): array => [
        'event_id' => $shot['event_id'],
        'x' => $shot['x'],
        'y' => $shot['y'],
        'body_part' => $shot['body_part'],
        'technique' => $shot['technique'],
        'shot_type' => $shot['shot_type'],
    ], $eligible);
    $body = json_encode(['shots' => $features], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/json\r\nAccept: application/json\r\n",
            'content' => $body,
            'timeout' => 2,
            'ignore_errors' => true,
        ],
    ]);

    $url = rtrim((string) (getenv('PYTHON_SERVICE_URL') ?: 'http://127.0.0.1:8001'), '/') . '/predict';
    $response = @file_get_contents($url, false, $context);
    $statusLine = $http_response_header[0] ?? '';
    if ($response === false || !str_contains($statusLine, ' 200 ')) {
        return [[], 'unavailable', null];
    }

    try {
        $decoded = json_decode($response, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return [[], 'unavailable', null];
    }
    if (!is_array($decoded['predictions'] ?? null)) {
        return [[], 'unavailable', null];
    }

    $predictions = [];
    foreach ($decoded['predictions'] as $prediction) {
        $eventId = $prediction['event_id'] ?? null;
        $probability = $prediction['probability'] ?? null;
        if (is_string($eventId) && is_numeric($probability)
            && (float) $probability >= 0 && (float) $probability <= 1) {
            $predictions[$eventId] = (float) $probability;
        }
    }

    $model = is_string($decoded['model'] ?? null) ? $decoded['model'] : 'python-model';
    return [$predictions, 'available', $model];
}

try {
    $repository = new StatsBombRepository(app_database());
    $action = (string) ($_GET['action'] ?? '');

    if ($action === 'competitions') {
        json_response([
            'competitions' => $repository->competitions(),
            'dataset' => $repository->datasetMetadata(),
        ]);
    }

    if ($action === 'match') {
        $matchId = filter_var($_GET['match_id'] ?? null, FILTER_VALIDATE_INT);
        if ($matchId === false || (int) $matchId <= 0) {
            json_response(['error' => 'A valid match_id is required.'], 400);
        }
        $match = $repository->findMatch((int) $matchId);
        if ($match === null) {
            json_response(['error' => 'Match not found.'], 404);
        }
        json_response(['match' => $match]);
    }

    if ($action === 'matches') {
        $competitionId = filter_var($_GET['competition_id'] ?? null, FILTER_VALIDATE_INT);
        $seasonId = filter_var($_GET['season_id'] ?? null, FILTER_VALIDATE_INT);
        if ($competitionId === false || $seasonId === false) {
            json_response(['error' => 'Choose a competition and season.'], 400);
        }
        json_response(['matches' => $repository->matches((int) $competitionId, (int) $seasonId, requested_year())]);
    }

    if ($action === 'search_matches') {
        $query = $_GET['q'] ?? '';
        $page = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT);
        $sort = $_GET['sort'] ?? 'balanced';
        if (!is_string($query) || strlen($query) > 800 || $page === false || $page < 1 || $page > 10000
            || !is_string($sort) || !in_array($sort, ['balanced', 'year', 'competition', 'recent'], true)) {
            json_response(['error' => 'Invalid search or page.'], 400);
        }
        json_response($repository->searchMatches(trim($query), requested_year(), (int) $page, $sort));
    }

    if ($action === 'competition_stats') {
        $competitionId = filter_var($_GET['competition_id'] ?? null, FILTER_VALIDATE_INT);
        $seasonId = filter_var($_GET['season_id'] ?? null, FILTER_VALIDATE_INT);
        if ($competitionId === false || $seasonId === false) {
            json_response(['error' => 'Choose a competition and season.'], 400);
        }
        json_response($repository->competitionStats((int) $competitionId, (int) $seasonId, requested_year()));
    }

    if ($action === 'shots') {
        $matchId = filter_var($_GET['match_id'] ?? null, FILTER_VALIDATE_INT);
        if ($matchId === false || (int) $matchId <= 0) {
            json_response(['error' => 'A valid match_id is required.'], 400);
        }
        $match = $repository->findMatch((int) $matchId);
        if ($match === null) {
            json_response(['error' => 'Match not found.'], 404);
        }

        $team = trim((string) ($_GET['team'] ?? ''));
        $periodValue = $_GET['period'] ?? '';
        $period = null;
        if ($periodValue !== '') {
            $parsedPeriod = filter_var($periodValue, FILTER_VALIDATE_INT);
            if ($parsedPeriod === false || $parsedPeriod < 1 || $parsedPeriod > 5) {
                json_response(['error' => 'Period must be between 1 and 5.'], 400);
            }
            $period = (int) $parsedPeriod;
        }

        $shots = $repository->shots((int) $matchId, $team === '' ? null : $team, $period);
        [$predictions, $predictionStatus, $model] = request_predictions($shots);
        foreach ($shots as &$shot) {
            $shot['probability'] = $predictions[$shot['event_id']] ?? null;
        }
        unset($shot);

        $mapped = count(array_filter($shots, static fn (array $shot): bool => $shot['location_status'] === 'valid'));
        $goals = count(array_filter($shots, static fn (array $shot): bool => strcasecmp($shot['outcome'], 'Goal') === 0));
        json_response([
            'match' => $match,
            'shots' => $shots,
            'totals' => [
                'shots' => count($shots),
                'mapped' => $mapped,
                'goals' => $goals,
            ],
            'prediction_status' => $predictionStatus,
            'model' => $model,
        ]);
    }

    json_response(['error' => 'Unknown API action.'], 404);
} catch (Throwable $error) {
    error_log($error->getMessage());
    json_response(['error' => 'The request could not be completed. Check the app setup and database.'], 500);
}
