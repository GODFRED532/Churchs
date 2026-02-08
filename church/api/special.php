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
            getSpecialGiving($_GET['id']);
        } else {
            getSpecialGivings();
        }
        break;
    case 'POST':
        addSpecialGiving();
        break;
    case 'PUT':
        updateSpecialGiving();
        break;
    case 'DELETE':
        deleteSpecialGiving();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getSpecialGivings() {
    global $pdo;

    try {
        $currentMonth = date('Y-m');

        $sql = "SELECT
            id,
            donor_name,
            amount,
            purpose,
            payment_date,
            notes,
            created_at,
            updated_at
            FROM financial_entries
            WHERE type = 'special'
            AND DATE_FORMAT(payment_date, '%Y-%m') = :current_month
            ORDER BY payment_date DESC";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':current_month' => $currentMonth]);
        $givings = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if (empty($givings)) {
            $fallbackSql = "SELECT
                id,
                donor_name,
                amount,
                purpose,
                payment_date,
                notes,
                created_at,
                updated_at
                FROM financial_entries
                WHERE type = 'special'
                ORDER BY payment_date DESC
                LIMIT 10";

            $fallbackStmt = $pdo->prepare($fallbackSql);
            $fallbackStmt->execute();
            $givings = $fallbackStmt->fetchAll(PDO::FETCH_ASSOC);
        }

        $totalSql = "SELECT SUM(amount) as total, COUNT(id) as count
            FROM financial_entries
            WHERE type = 'special'
            AND DATE_FORMAT(payment_date, '%Y-%m') = :current_month";

        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute([':current_month' => $currentMonth]);
        $totalResult = $totalStmt->fetch(PDO::FETCH_ASSOC);

        $monthlyTotal = floatval($totalResult['total'] ?? 0);
        $giftCount = intval($totalResult['count'] ?? 0);

        if ($monthlyTotal == 0 && !empty($givings)) {
            $monthlyTotal = array_sum(array_column($givings, 'amount'));
            $giftCount = count($givings);
        }

        // Get breakdown by type (purpose)
        $breakdownSql = "SELECT
            purpose,
            SUM(amount) as total
            FROM financial_entries
            WHERE type = 'special'
            AND DATE_FORMAT(payment_date, '%Y-%m') = :current_month
            GROUP BY purpose
            ORDER BY total DESC";

        $breakdownStmt = $pdo->prepare($breakdownSql);
        $breakdownStmt->execute([':current_month' => $currentMonth]);
        $breakdown = $breakdownStmt->fetchAll(PDO::FETCH_ASSOC);

        $response = [
            'success' => true,
            'data' => $givings,
            'monthly_total' => $monthlyTotal,
            'gift_count' => $giftCount,
            'breakdown' => $breakdown,
            'period' => $currentMonth
        ];

        echo json_encode($response);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getSpecialGiving($id) {
    global $pdo;

    try {
        $sql = "SELECT
            id,
            donor_name,
            amount,
            purpose,
            payment_date,
            notes,
            status,
            created_at,
            updated_at
            FROM financial_entries
            WHERE id = :id AND type = 'special'";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $giving = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($giving) {
            echo json_encode([
                'success' => true,
                'data' => [$giving]
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Special giving not found']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addSpecialGiving() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!isset($input['donor_name']) || !isset($input['amount']) || !isset($input['purpose']) || !isset($input['payment_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Donor name, amount, purpose, and payment date are required']);
            return;
        }

        $sql = "INSERT INTO financial_entries (type, donor_name, amount, purpose, payment_date, notes, status)
                VALUES ('special', :donor_name, :amount, :purpose, :payment_date, :notes, 'Paid')";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':donor_name' => $input['donor_name'],
            ':amount' => $input['amount'],
            ':purpose' => $input['purpose'],
            ':payment_date' => $input['payment_date'],
            ':notes' => $input['notes'] ?? null
        ]);

        $givingId = $pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'message' => 'Special giving added successfully',
            'id' => $givingId
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateSpecialGiving() {
    global $pdo;

    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $givingId = $input['id'] ?? null;

        if (!$givingId) {
            http_response_code(400);
            echo json_encode(['error' => 'Giving ID is required']);
            return;
        }

        $sql = "UPDATE financial_entries SET
                donor_name = :donor_name,
                amount = :amount,
                purpose = :purpose,
                payment_date = :payment_date,
                notes = :notes,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND type = 'special'";

        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $givingId,
            ':donor_name' => $input['donor_name'],
            ':amount' => $input['amount'],
            ':purpose' => $input['purpose'],
            ':payment_date' => $input['payment_date'],
            ':notes' => $input['notes'] ?? null
        ]);

        echo json_encode([
            'success' => true,
            'message' => 'Special giving updated successfully'
        ]);

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteSpecialGiving() {
    global $pdo;

    try {
        $givingId = $_GET['id'] ?? null;

        if (!$givingId) {
            http_response_code(400);
            echo json_encode(['error' => 'Giving ID is required']);
            return;
        }

        $sql = "DELETE FROM financial_entries WHERE id = :id AND type = 'special'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $givingId]);

        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'Special giving deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Special giving not found or already deleted']);
        }

    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
