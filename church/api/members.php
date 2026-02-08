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
        getMembers();
        break;
    case 'POST':
        addMember();
        break;
    case 'PUT':
        updateMember();
        break;
    case 'DELETE':
        deleteMember();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getMembers() {
    global $pdo;
    
    try {
        // Get filter parameters
        $statusFilter = $_GET['status'] ?? '';
        $searchTerm = $_GET['search'] ?? '';
        
        // Build the query
        $sql = "SELECT id, name, phone, email, status, join_date, address, created_at, updated_at FROM members WHERE 1=1";
        $params = [];
        
        // Add status filter
        if (!empty($statusFilter)) {
            $sql .= " AND status = :status";
            $params[':status'] = $statusFilter;
        }
        
        // Add search filter
        if (!empty($searchTerm)) {
            $sql .= " AND (name LIKE :search OR email LIKE :search OR phone LIKE :search)";
            $params[':search'] = '%' . $searchTerm . '%';
        }
        
        $sql .= " ORDER BY name ASC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $members = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get summary statistics
        $summarySql = "SELECT 
            COUNT(*) as total,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
            SUM(CASE WHEN status = 'visitor' THEN 1 ELSE 0 END) as visitors,
            SUM(CASE WHEN status = 'prospect' THEN 1 ELSE 0 END) as prospects,
            SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) as inactive,
            SUM(CASE WHEN status = 'transferred' THEN 1 ELSE 0 END) as transferred
            FROM members";
        
        $summaryStmt = $pdo->prepare($summarySql);
        $summaryStmt->execute();
        $summary = $summaryStmt->fetch(PDO::FETCH_ASSOC);
        
        // Format the response
        $response = [
            'success' => true,
            'data' => $members,
            'summary' => $summary
        ];
        
        echo json_encode($response);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addMember() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        if (empty($input['name']) || empty($input['status']) || empty($input['join_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Name, status, and join date are required']);
            return;
        }
        
        $sql = "INSERT INTO members (name, phone, email, status, join_date, address) 
                VALUES (:name, :phone, :email, :status, :join_date, :address)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':name' => $input['name'],
            ':phone' => $input['phone'] ?? null,
            ':email' => $input['email'] ?? null,
            ':status' => $input['status'],
            ':join_date' => $input['join_date'],
            ':address' => $input['address'] ?? null
        ]);
        
        $memberId = $pdo->lastInsertId();
        
        // Fetch the created member
        $selectSql = "SELECT * FROM members WHERE id = :id";
        $selectStmt = $pdo->prepare($selectSql);
        $selectStmt->execute([':id' => $memberId]);
        $member = $selectStmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'message' => 'Member added successfully',
            'data' => $member
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateMember() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $memberId = $input['id'] ?? null;
        
        if (!$memberId) {
            http_response_code(400);
            echo json_encode(['error' => 'Member ID is required']);
            return;
        }
        
        $sql = "UPDATE members SET 
                name = :name, 
                phone = :phone, 
                email = :email, 
                status = :status, 
                join_date = :join_date, 
                address = :address,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $memberId,
            ':name' => $input['name'],
            ':phone' => $input['phone'] ?? null,
            ':email' => $input['email'] ?? null,
            ':status' => $input['status'],
            ':join_date' => $input['join_date'],
            ':address' => $input['address'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Member updated successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteMember() {
    global $pdo;
    
    try {
        $memberId = $_GET['id'] ?? null;
        
        if (!$memberId) {
            http_response_code(400);
            echo json_encode(['error' => 'Member ID is required']);
            return;
        }
        
        $sql = "DELETE FROM members WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $memberId]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Member deleted successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
