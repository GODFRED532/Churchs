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
            getOfferingCollection($_GET['id']);
        } else {
            getOfferingCollections();
        }
        break;
    case 'POST':
        addOfferingCollection();
        break;
    case 'PUT':
        updateOfferingCollection();
        break;
    case 'DELETE':
        deleteOfferingCollection();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getOfferingCollections() {
    global $pdo;
    
    try {
        // Get current month's offering collections
        $currentMonth = date('Y-m');
        
        $sql = "SELECT 
            id,
            service_date,
            amount,
            usher,
            member_name,
            donor_name,
            notes,
            created_at,
            updated_at
            FROM financial_entries 
            WHERE type = 'offering' 
            AND DATE_FORMAT(service_date, '%Y-%m') = :current_month
            ORDER BY service_date DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':current_month' => $currentMonth]);
        $collections = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // If no current month data, get recent offering collections (last 10 entries)
        if (empty($collections)) {
            $fallbackSql = "SELECT 
                id,
                service_date,
                amount,
                usher,
                member_name,
                donor_name,
                notes,
                created_at,
                updated_at
                FROM financial_entries 
                WHERE type = 'offering' 
                ORDER BY service_date DESC
                LIMIT 10";
            
            $fallbackStmt = $pdo->prepare($fallbackSql);
            $fallbackStmt->execute();
            $collections = $fallbackStmt->fetchAll(PDO::FETCH_ASSOC);
        }
        
        // Get monthly total for current month
        $totalSql = "SELECT SUM(amount) as total
            FROM financial_entries
            WHERE type = 'offering'
            AND DATE_FORMAT(service_date, '%Y-%m') = :current_month";
        
        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute([':current_month' => $currentMonth]);
        $totalResult = $totalStmt->fetch(PDO::FETCH_ASSOC);
        
        // If no current month data, calculate total from available data
        $monthlyTotal = floatval($totalResult['total'] ?? 0);
        if ($monthlyTotal == 0 && !empty($collections)) {
            $monthlyTotal = array_sum(array_column($collections, 'amount'));
        }
        
        $response = [
            'success' => true,
            'data' => $collections,
            'monthly_total' => $monthlyTotal,
            'period' => $currentMonth
        ];
        
        echo json_encode($response);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getOfferingCollection($id) {
    global $pdo;
    
    try {
        $sql = "SELECT 
            id,
            service_date,
            amount,
            usher,
            member_name,
            donor_name,
            notes,
            status,
            created_at,
            updated_at
            FROM financial_entries 
            WHERE id = :id AND type = 'offering'";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $collection = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($collection) {
            echo json_encode([
                'success' => true,
                'data' => [$collection]
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Offering collection not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addOfferingCollection() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['service_date']) || !isset($input['amount'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Service date and amount are required']);
            return;
        }
        
        $sql = "INSERT INTO financial_entries (type, service_date, amount, usher, notes, status) 
                VALUES ('offering', :service_date, :amount, :usher, :notes, 'Paid')";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':service_date' => $input['service_date'],
            ':amount' => $input['amount'],
            ':usher' => $input['usher'] ?? null,
            ':notes' => $input['notes'] ?? null
        ]);
        
        $collectionId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Offering collection added successfully',
            'id' => $collectionId
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateOfferingCollection() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $collectionId = $input['id'] ?? null;
        
        if (!$collectionId) {
            http_response_code(400);
            echo json_encode(['error' => 'Collection ID is required']);
            return;
        }
        
        $sql = "UPDATE financial_entries SET 
                service_date = :service_date, 
                amount = :amount, 
                usher = :usher, 
                notes = :notes,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND type = 'offering'";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $collectionId,
            ':service_date' => $input['service_date'],
            ':amount' => $input['amount'],
            ':usher' => $input['usher'] ?? null,
            ':notes' => $input['notes'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Offering collection updated successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteOfferingCollection() {
    global $pdo;
    
    try {
        $collectionId = $_GET['id'] ?? null;
        
        if (!$collectionId) {
            http_response_code(400);
            echo json_encode(['error' => 'Collection ID is required']);
            return;
        }
        
        $sql = "DELETE FROM financial_entries WHERE id = :id AND type = 'offering'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $collectionId]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Offering collection deleted successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Offering collection not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
