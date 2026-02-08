<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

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
        getFinancialSummary();
        break;
    case 'POST':
        addFinancialEntry();
        break;
    case 'PUT':
        updateFinancialEntry();
        break;
    case 'DELETE':
        deleteFinancialEntry();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getFinancialSummary() {
    global $pdo;
    
    try {
        // Get current month's data
        $currentMonth = date('Y-m');
        
        // Get totals for each type for current month
        $sql = "SELECT 
            type,
            SUM(amount) as total
            FROM financial_entries 
            WHERE (
                (type IN ('tithe', 'offering') AND DATE_FORMAT(service_date, '%Y-%m') = :current_month) OR
                (type IN ('dues', 'special') AND DATE_FORMAT(payment_date, '%Y-%m') = :current_month)
            )
            GROUP BY type";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':current_month' => $currentMonth]);
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Initialize totals
        $totals = [
            'tithe' => 0,
            'offering' => 0,
            'dues' => 0,
            'special' => 0
        ];
        
        // Update totals from database
        foreach ($results as $row) {
            $totals[$row['type']] = floatval($row['total']);
        }
        
        // Get all-time totals for summary
        $allTimeSql = "SELECT 
            type,
            SUM(amount) as total
            FROM financial_entries 
            GROUP BY type";
        
        $allTimeStmt = $pdo->prepare($allTimeSql);
        $allTimeStmt->execute();
        $allTimeResults = $allTimeStmt->fetchAll(PDO::FETCH_ASSOC);
        
        $allTimeTotals = [
            'tithe' => 0,
            'offering' => 0,
            'dues' => 0,
            'special' => 0
        ];
        
        foreach ($allTimeResults as $row) {
            $allTimeTotals[$row['type']] = floatval($row['total']);
        }
        
        $response = [
            'success' => true,
            'data' => $totals,
            'summary' => $allTimeTotals,
            'period' => $currentMonth
        ];
        
        echo json_encode($response);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addFinancialEntry() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        if (empty($input['type']) || empty($input['amount'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Type and amount are required']);
            return;
        }
        
        $sql = "INSERT INTO financial_entries (type, service_date, amount, usher, member_name, donor_name, purpose, payment_date, status, notes) 
                VALUES (:type, :service_date, :amount, :usher, :member_name, :donor_name, :purpose, :payment_date, :status, :notes)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':type' => $input['type'],
            ':service_date' => $input['service_date'] ?? date('Y-m-d'),
            ':amount' => $input['amount'],
            ':usher' => $input['usher'] ?? null,
            ':member_name' => $input['member_name'] ?? null,
            ':donor_name' => $input['donor_name'] ?? null,
            ':purpose' => $input['purpose'] ?? null,
            ':payment_date' => $input['payment_date'] ?? date('Y-m-d'),
            ':status' => $input['status'] ?? 'Paid',
            ':notes' => $input['notes'] ?? null
        ]);
        
        $entryId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Financial entry added successfully',
            'id' => $entryId
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateFinancialEntry() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $entryId = $input['id'] ?? null;
        
        if (!$entryId) {
            http_response_code(400);
            echo json_encode(['error' => 'Entry ID is required']);
            return;
        }
        
        $sql = "UPDATE financial_entries SET 
                type = :type, 
                service_date = :service_date, 
                amount = :amount, 
                usher = :usher, 
                member_name = :member_name, 
                donor_name = :donor_name, 
                purpose = :purpose, 
                payment_date = :payment_date, 
                status = :status, 
                notes = :notes,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $entryId,
            ':type' => $input['type'],
            ':service_date' => $input['service_date'],
            ':amount' => $input['amount'],
            ':usher' => $input['usher'] ?? null,
            ':member_name' => $input['member_name'] ?? null,
            ':donor_name' => $input['donor_name'] ?? null,
            ':purpose' => $input['purpose'] ?? null,
            ':payment_date' => $input['payment_date'],
            ':status' => $input['status'],
            ':notes' => $input['notes'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Financial entry updated successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteFinancialEntry() {
    global $pdo;
    
    try {
        $entryId = $_GET['id'] ?? null;
        
        if (!$entryId) {
            http_response_code(400);
            echo json_encode(['error' => 'Entry ID is required']);
            return;
        }
        
        $sql = "DELETE FROM financial_entries WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $entryId]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Financial entry deleted successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
