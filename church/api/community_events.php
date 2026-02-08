<?php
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
            getCommunityEvent($_GET['id']);
        } else {
            getCommunityEvents();
        }
        break;
    case 'POST':
        addCommunityEvent();
        break;
    case 'PUT':
        updateCommunityEvent();
        break;
    case 'DELETE':
        deleteCommunityEvent();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getCommunityEvents() {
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
            WHERE type = 'community'
            ORDER BY date DESC, time DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute();
        $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $totalSql = "SELECT 
            COUNT(*) as total_count,
            SUM(CASE WHEN status = 'planned' THEN 1 ELSE 0 END) as planned_count,
            SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_count,
            SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
            SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count
            FROM events 
            WHERE type = 'community'";

        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute();
        $totals = $totalStmt->fetch(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'data' => $events,
            'planned_count' => $totals['planned_count'] ?: 0,
            'confirmed_count' => $totals['confirmed_count'] ?: 0,
            'completed_count' => $totals['completed_count'] ?: 0,
            'cancelled_count' => $totals['cancelled_count'] ?: 0,
            'total_count' => $totals['total_count'] ?: 0
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getCommunityEvent($id) {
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
            WHERE id = :id AND type = 'community'";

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
            echo json_encode(['error' => 'Community event not found']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addCommunityEvent() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!isset($input['name']) || !isset($input['date']) || !isset($input['time']) || !isset($input['location']) || !isset($input['status'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Name, date, time, location, and status are required']);
            return;
        }

        $sql = "INSERT INTO events (name, type, date, time, location, status, description)
                VALUES (:name, 'community', :date, :time, :location, :status, :description)";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':name' => $input['name'],
            ':date' => $input['date'],
            ':time' => $input['time'],
            ':location' => $input['location'],
            ':status' => $input['status'],
            ':description' => $input['description'] ?? null
        ]);

        $eventId = $pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'message' => 'Community event added successfully',
            'id' => $eventId
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateCommunityEvent() {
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
                WHERE id = :id AND type = 'community'";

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
            'message' => 'Community event updated successfully'
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteCommunityEvent() {
    global $pdo;

    try {
        $eventId = $_GET['id'] ?? null;

        if (!$eventId) {
            http_response_code(400);
            echo json_encode(['error' => 'Event ID is required']);
            return;
        }

        $sql = "DELETE FROM events WHERE id = :id AND type = 'community'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $eventId]);

        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'Community event deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Community event not found or already deleted']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
