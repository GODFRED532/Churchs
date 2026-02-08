<?php
// Suppress any warnings or errors that might output HTML
error_reporting(0);
ini_set('display_errors', 0);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Database configuration
$host = 'localhost';
$dbname = 'church_management';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];

switch($method) {
    case 'GET':
        if (isset($_GET['id'])) {
            getSpecialEvent($_GET['id']);
        } else {
            getSpecialEvents();
        }
        break;
    case 'POST':
        addSpecialEvent();
        break;
    case 'PUT':
        updateSpecialEvent();
        break;
    case 'DELETE':
        deleteSpecialEvent();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getSpecialEvents() {
    global $pdo;

    try {
        $currentMonth = date('Y-m');

        $sql = "SELECT
            id,
            name,
            date,
            time,
            location,
            status,
            description,
            created_at,
            updated_at
            FROM events
            WHERE type = 'special'
            ORDER BY date DESC, time DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute();
        $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $totalSql = "SELECT 
            COUNT(*) as total_count,
            SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) as planned_count,
            SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_count,
            SUM(CASE WHEN status IN ('confirmed', 'planned') THEN 1 ELSE 0 END) as active_count
            FROM events
            WHERE type = 'special'";

        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute();
        $totalResult = $totalStmt->fetch(PDO::FETCH_ASSOC);

        $totalCount = intval($totalResult['total_count'] ?? 0);
        $plannedCount = intval($totalResult['planned_count'] ?? 0);
        $confirmedCount = intval($totalResult['confirmed_count'] ?? 0);
        $activeCount = intval($totalResult['active_count'] ?? 0);

        if ($totalCount == 0 && !empty($events)) {
            $totalCount = count($events);
            $plannedCount = count(array_filter($events, function($event) {
                return $event['status'] === 'planned';
            }));
            $confirmedCount = count(array_filter($events, function($event) {
                return $event['status'] === 'confirmed';
            }));
            $activeCount = count(array_filter($events, function($event) {
                return in_array($event['status'], ['confirmed', 'planned']);
            }));
        }

        $response = [
            'success' => true,
            'data' => $events,
            'total_count' => $totalCount,
            'planned_count' => $plannedCount,
            'confirmed_count' => $confirmedCount,
            'active_count' => $activeCount,
            'period' => $currentMonth
        ];

        echo json_encode($response);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getSpecialEvent($id) {
    global $pdo;

    try {
        $sql = "SELECT
            id,
            name,
            date,
            time,
            location,
            status,
            description,
            created_at,
            updated_at
            FROM events
            WHERE id = :id AND type = 'special'";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $event = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($event) {
            echo json_encode([
                'success' => true,
                'data' => [$event]
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Special event not found']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addSpecialEvent() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!isset($input['name']) || !isset($input['date']) || !isset($input['time']) || !isset($input['location'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Event name, date, time, and location are required']);
            return;
        }

        $sql = "INSERT INTO events (name, type, date, time, location, status, description)
                VALUES (:name, 'special', :date, :time, :location, :status, :description)";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':name' => $input['name'],
            ':date' => $input['date'],
            ':time' => $input['time'],
            ':location' => $input['location'],
            ':status' => $input['status'] ?? 'planned',
            ':description' => $input['description'] ?? null
        ]);

        $eventId = $pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'message' => 'Special event added successfully',
            'id' => $eventId
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateSpecialEvent() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $eventId = $input['id'] ?? null;

        if (!$eventId) {
            http_response_code(400);
            echo json_encode(['error' => 'Event ID is required']);
            return;
        }

        $sql = "UPDATE events SET
                name = :name,
                date = :date,
                time = :time,
                location = :location,
                status = :status,
                description = :description,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND type = 'special'";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $eventId,
            ':name' => $input['name'],
            ':date' => $input['date'],
            ':time' => $input['time'],
            ':location' => $input['location'],
            ':status' => $input['status'],
            ':description' => $input['description'] ?? null
        ]);

        echo json_encode([
            'success' => true,
            'message' => 'Special event updated successfully'
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteSpecialEvent() {
    global $pdo;

    try {
        $eventId = $_GET['id'] ?? null;

        if (!$eventId) {
            http_response_code(400);
            echo json_encode(['error' => 'Event ID is required']);
            return;
        }

        $sql = "DELETE FROM events WHERE id = :id AND type = 'special'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $eventId]);

        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'Special event deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Special event not found or already deleted']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
