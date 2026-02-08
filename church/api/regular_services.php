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
            getRegularService($_GET['id']);
        } else {
            getRegularServices();
        }
        break;
    case 'POST':
        addRegularService();
        break;
    case 'PUT':
        updateRegularService();
        break;
    case 'DELETE':
        deleteRegularService();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getRegularServices() {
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
            WHERE type = 'regular'
            AND DATE_FORMAT(date, '%Y-%m') = :current_month
            ORDER BY date ASC, time ASC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':current_month' => $currentMonth]);
        $services = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if (empty($services)) {
            $fallbackSql = "SELECT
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
                WHERE type = 'regular'
                ORDER BY date DESC, time ASC
                LIMIT 20";

            $fallbackStmt = $pdo->prepare($fallbackSql);
            $fallbackStmt->execute();
            $services = $fallbackStmt->fetchAll(PDO::FETCH_ASSOC);
        }

        $totalSql = "SELECT 
            COUNT(*) as total_count,
            SUM(CASE WHEN status IN ('confirmed', 'planned') THEN 1 ELSE 0 END) as active_count
            FROM events
            WHERE type = 'regular'";

        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute();
        $totalResult = $totalStmt->fetch(PDO::FETCH_ASSOC);

        $totalCount = intval($totalResult['total_count'] ?? 0);
        $activeCount = intval($totalResult['active_count'] ?? 0);

        if ($totalCount == 0 && !empty($services)) {
            $totalCount = count($services);
            $activeCount = count(array_filter($services, function($service) {
                return in_array($service['status'], ['confirmed', 'planned']);
            }));
        }

        $response = [
            'success' => true,
            'data' => $services,
            'total_count' => $totalCount,
            'active_count' => $activeCount,
            'period' => $currentMonth
        ];

        echo json_encode($response);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getRegularService($id) {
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
            WHERE id = :id AND type = 'regular'";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $service = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($service) {
            echo json_encode([
                'success' => true,
                'data' => [$service]
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Regular service not found']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addRegularService() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!isset($input['name']) || !isset($input['date']) || !isset($input['time']) || !isset($input['location'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Service name, date, time, and location are required']);
            return;
        }

        $sql = "INSERT INTO events (name, type, date, time, location, status, description)
                VALUES (:name, 'regular', :date, :time, :location, :status, :description)";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':name' => $input['name'],
            ':date' => $input['date'],
            ':time' => $input['time'],
            ':location' => $input['location'],
            ':status' => $input['status'] ?? 'planned',
            ':description' => $input['description'] ?? null
        ]);

        $serviceId = $pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'message' => 'Regular service added successfully',
            'id' => $serviceId
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateRegularService() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $serviceId = $input['id'] ?? null;

        if (!$serviceId) {
            http_response_code(400);
            echo json_encode(['error' => 'Service ID is required']);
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
                WHERE id = :id AND type = 'regular'";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $serviceId,
            ':name' => $input['name'],
            ':date' => $input['date'],
            ':time' => $input['time'],
            ':location' => $input['location'],
            ':status' => $input['status'],
            ':description' => $input['description'] ?? null
        ]);

        echo json_encode([
            'success' => true,
            'message' => 'Regular service updated successfully'
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteRegularService() {
    global $pdo;

    try {
        $serviceId = $_GET['id'] ?? null;

        if (!$serviceId) {
            http_response_code(400);
            echo json_encode(['error' => 'Service ID is required']);
            return;
        }

        $sql = "DELETE FROM events WHERE id = :id AND type = 'regular'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $serviceId]);

        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'Regular service deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Regular service not found or already deleted']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
