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
            getDuesPayment($_GET['id']);
        } else {
            getDuesPayments();
        }
        break;
    case 'POST':
        addDuesPayment();
        break;
    case 'PUT':
        updateDuesPayment();
        break;
    case 'DELETE':
        deleteDuesPayment();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getDuesPayments() {
    global $pdo;
    
    try {
        // Get current month's dues payments
        $currentMonth = date('Y-m');
        
        $sql = "SELECT 
            id,
            payment_date,
            service_date,
            amount,
            member_name,
            donor_name,
            payment_method,
            notes,
            created_at,
            updated_at
            FROM financial_entries 
            WHERE type = 'dues' 
            AND DATE_FORMAT(payment_date, '%Y-%m') = :current_month
            ORDER BY payment_date DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':current_month' => $currentMonth]);
        $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // If no current month data, get recent dues payments (last 10 entries)
        if (empty($payments)) {
            $fallbackSql = "SELECT 
                id,
                payment_date,
                service_date,
                amount,
                member_name,
                donor_name,
                payment_method,
                notes,
                created_at,
                updated_at
                FROM financial_entries 
                WHERE type = 'dues' 
                ORDER BY payment_date DESC
                LIMIT 10";
            
            $fallbackStmt = $pdo->prepare($fallbackSql);
            $fallbackStmt->execute();
            $payments = $fallbackStmt->fetchAll(PDO::FETCH_ASSOC);
        }
        
        // Get monthly total for current month
        $totalSql = "SELECT SUM(amount) as total, COUNT(*) as count
            FROM financial_entries
            WHERE type = 'dues'
            AND DATE_FORMAT(payment_date, '%Y-%m') = :current_month";
        
        $totalStmt = $pdo->prepare($totalSql);
        $totalStmt->execute([':current_month' => $currentMonth]);
        $totalResult = $totalStmt->fetch(PDO::FETCH_ASSOC);
        
        // If no current month data, calculate total from available data
        $monthlyTotal = floatval($totalResult['total'] ?? 0);
        $paymentCount = intval($totalResult['count'] ?? 0);
        
        if ($monthlyTotal == 0 && !empty($payments)) {
            $monthlyTotal = array_sum(array_column($payments, 'amount'));
            $paymentCount = count($payments);
        }
        
        $response = [
            'success' => true,
            'data' => $payments,
            'monthly_total' => $monthlyTotal,
            'payment_count' => $paymentCount,
            'period' => $currentMonth
        ];
        
        echo json_encode($response);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getDuesPayment($id) {
    global $pdo;
    
    try {
        $sql = "SELECT 
            id,
            payment_date,
            service_date,
            amount,
            member_name,
            donor_name,
            payment_method,
            notes,
            status,
            created_at,
            updated_at
            FROM financial_entries 
            WHERE id = :id AND type = 'dues'";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $payment = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($payment) {
            echo json_encode([
                'success' => true,
                'data' => [$payment]
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Dues payment not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addDuesPayment() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['member_name']) || !isset($input['amount']) || !isset($input['payment_date']) || !isset($input['payment_method'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Member name, amount, payment date, and payment method are required']);
            return;
        }
        
        $sql = "INSERT INTO financial_entries (type, member_name, amount, payment_date, payment_method, notes, status) 
                VALUES ('dues', :member_name, :amount, :payment_date, :payment_method, :notes, 'Paid')";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':member_name' => $input['member_name'],
            ':amount' => $input['amount'],
            ':payment_date' => $input['payment_date'],
            ':payment_method' => $input['payment_method'],
            ':notes' => $input['notes'] ?? null
        ]);
        
        $paymentId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Dues payment added successfully',
            'id' => $paymentId
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateDuesPayment() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $paymentId = $input['id'] ?? null;
        
        if (!$paymentId) {
            http_response_code(400);
            echo json_encode(['error' => 'Payment ID is required']);
            return;
        }
        
        $sql = "UPDATE financial_entries SET 
                member_name = :member_name,
                amount = :amount,
                payment_date = :payment_date,
                payment_method = :payment_method,
                notes = :notes,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id AND type = 'dues'";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $paymentId,
            ':member_name' => $input['member_name'],
            ':amount' => $input['amount'],
            ':payment_date' => $input['payment_date'],
            ':payment_method' => $input['payment_method'],
            ':notes' => $input['notes'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Dues payment updated successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteDuesPayment() {
    global $pdo;
    
    try {
        $paymentId = $_GET['id'] ?? null;
        
        if (!$paymentId) {
            http_response_code(400);
            echo json_encode(['error' => 'Payment ID is required']);
            return;
        }
        
        $sql = "DELETE FROM financial_entries WHERE id = :id AND type = 'dues'";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $paymentId]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Dues payment deleted successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Dues payment not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
