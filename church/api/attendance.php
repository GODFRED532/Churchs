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
$action = $_GET['action'] ?? 'list';

switch($method) {
    case 'GET':
        switch($action) {
            case 'list':
                getAttendanceList();
                break;
            case 'service':
                getServiceAttendance();
                break;
            case 'member':
                getMemberAttendance();
                break;
            case 'stats':
                getAttendanceStats();
                break;
            default:
                getAttendanceList();
                break;
        }
        break;
    case 'POST':
        switch($action) {
            case 'add':
                addAttendance();
                break;
            case 'bulk':
                addBulkAttendance();
                break;
            default:
                addAttendance();
                break;
        }
        break;
    case 'PUT':
        updateAttendance();
        break;
    case 'DELETE':
        deleteAttendance();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getAttendanceList() {
    global $pdo;
    
    try {
        $page = $_GET['page'] ?? 1;
        $limit = $_GET['limit'] ?? 50;
        $offset = ($page - 1) * $limit;
        
        $dateFrom = $_GET['date_from'] ?? '';
        $dateTo = $_GET['date_to'] ?? '';
        $serviceId = $_GET['service_id'] ?? '';
        $memberId = $_GET['member_id'] ?? '';
        
        $whereConditions = [];
        $params = [];
        
        if ($dateFrom) {
            $whereConditions[] = "sa.service_date >= :date_from";
            $params[':date_from'] = $dateFrom;
        }
        
        if ($dateTo) {
            $whereConditions[] = "sa.service_date <= :date_to";
            $params[':date_to'] = $dateTo;
        }
        
        if ($serviceId) {
            $whereConditions[] = "sa.service_id = :service_id";
            $params[':service_id'] = $serviceId;
        }
        
        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
        
        $sql = "SELECT 
                    sa.id,
                    sa.service_id,
                    e.name as service_name,
                    sa.service_date,
                    sa.total_attendance,
                    sa.first_time_visitors,
                    sa.children_count,
                    sa.adults_count,
                    sa.seniors_count,
                    sa.notes,
                    sa.created_at
                FROM service_attendance sa
                LEFT JOIN events e ON sa.service_id = e.id
                $whereClause
                ORDER BY sa.service_date DESC
                LIMIT :limit OFFSET :offset";
        
        $stmt = $pdo->prepare($sql);
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        $attendance = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM service_attendance sa $whereClause";
        $countStmt = $pdo->prepare($countSql);
        foreach ($params as $key => $value) {
            $countStmt->bindValue($key, $value);
        }
        $countStmt->execute();
        $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        echo json_encode([
            'success' => true,
            'data' => $attendance,
            'pagination' => [
                'page' => intval($page),
                'limit' => intval($limit),
                'total' => intval($total),
                'pages' => ceil($total / $limit)
            ]
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getServiceAttendance() {
    global $pdo;
    
    try {
        $serviceId = $_GET['service_id'] ?? '';
        $date = $_GET['date'] ?? '';
        
        if (!$serviceId || !$date) {
            http_response_code(400);
            echo json_encode(['error' => 'Service ID and date are required']);
            return;
        }
        
        $sql = "SELECT 
                    sa.*,
                    e.name as service_name,
                    e.time as service_time,
                    e.location
                FROM service_attendance sa
                LEFT JOIN events e ON sa.service_id = e.id
                WHERE sa.service_id = :service_id AND sa.service_date = :date";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':service_id' => $serviceId,
            ':date' => $date
        ]);
        
        $attendance = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($attendance) {
            echo json_encode([
                'success' => true,
                'data' => $attendance
            ]);
        } else {
            echo json_encode([
                'success' => true,
                'data' => null
            ]);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getMemberAttendance() {
    global $pdo;
    
    try {
        $memberId = $_GET['member_id'] ?? '';
        $dateFrom = $_GET['date_from'] ?? '';
        $dateTo = $_GET['date_to'] ?? '';
        
        if (!$memberId) {
            http_response_code(400);
            echo json_encode(['error' => 'Member ID is required']);
            return;
        }
        
        $whereConditions = ['a.member_id = :member_id'];
        $params = [':member_id' => $memberId];
        
        if ($dateFrom) {
            $whereConditions[] = "a.attendance_date >= :date_from";
            $params[':date_from'] = $dateFrom;
        }
        
        if ($dateTo) {
            $whereConditions[] = "a.attendance_date <= :date_to";
            $params[':date_to'] = $dateTo;
        }
        
        $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);
        
        $sql = "SELECT 
                    a.*,
                    e.name as service_name,
                    e.time as service_time,
                    e.location,
                    m.name as member_name
                FROM attendance a
                LEFT JOIN events e ON a.service_id = e.id
                LEFT JOIN members m ON a.member_id = m.id
                $whereClause
                ORDER BY a.attendance_date DESC";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        
        $attendance = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => $attendance
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getAttendanceStats() {
    global $pdo;
    
    try {
        $dateFrom = $_GET['date_from'] ?? '';
        $dateTo = $_GET['date_to'] ?? '';
        
        $whereConditions = [];
        $params = [];
        
        if ($dateFrom) {
            $whereConditions[] = "service_date >= :date_from";
            $params[':date_from'] = $dateFrom;
        }
        
        if ($dateTo) {
            $whereConditions[] = "service_date <= :date_to";
            $params[':date_to'] = $dateTo;
        }
        
        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
        
        // Get basic stats
        $statsSql = "SELECT 
                        COUNT(*) as total_services,
                        AVG(total_attendance) as avg_attendance,
                        MAX(total_attendance) as peak_attendance,
                        MIN(total_attendance) as min_attendance,
                        SUM(first_time_visitors) as total_visitors,
                        SUM(children_count) as total_children,
                        SUM(adults_count) as total_adults,
                        SUM(seniors_count) as total_seniors
                    FROM service_attendance
                    $whereClause";
        
        $statsStmt = $pdo->prepare($statsSql);
        $statsStmt->execute($params);
        $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
        
        // Get monthly trends
        $trendsSql = "SELECT 
                        DATE_FORMAT(service_date, '%Y-%m') as month,
                        AVG(total_attendance) as avg_attendance,
                        MAX(total_attendance) as peak_attendance,
                        COUNT(*) as service_count
                    FROM service_attendance
                    $whereClause
                    GROUP BY DATE_FORMAT(service_date, '%Y-%m')
                    ORDER BY month DESC
                    LIMIT 12";
        
        $trendsStmt = $pdo->prepare($trendsSql);
        $trendsStmt->execute($params);
        $trends = $trendsStmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => [
                'stats' => $stats,
                'trends' => $trends
            ]
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addAttendance() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        if (empty($input['service_name']) || empty($input['service_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Service name and service date are required']);
            return;
        }
        
        // Find or create service
        $serviceId = null;
        if (!empty($input['service_id'])) {
            $serviceId = $input['service_id'];
        } else {
            // Try to find existing service by name
            $findServiceSql = "SELECT id FROM events WHERE name = :service_name AND type = 'regular' LIMIT 1";
            $findStmt = $pdo->prepare($findServiceSql);
            $findStmt->execute([':service_name' => $input['service_name']]);
            $service = $findStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($service) {
                $serviceId = $service['id'];
            } else {
                // Create new service if not found
                $createServiceSql = "INSERT INTO events (name, type, description, date, time, location, status) 
                                   VALUES (:name, 'regular', 'Regular Service', :date, '10:00:00', 'Main Sanctuary', 'active')";
                $createStmt = $pdo->prepare($createServiceSql);
                $createStmt->execute([
                    ':name' => $input['service_name'],
                    ':date' => $input['service_date']
                ]);
                $serviceId = $pdo->lastInsertId();
            }
        }
        
        // Always create a new record - allow multiple attendance records for the same service and date
        $sql = "INSERT INTO service_attendance 
                (service_id, service_date, total_attendance, first_time_visitors, children_count, adults_count, seniors_count, notes)
                VALUES (:service_id, :service_date, :total_attendance, :first_time_visitors, :children_count, :adults_count, :seniors_count, :notes)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':service_id' => $serviceId,
            ':service_date' => $input['service_date'],
            ':total_attendance' => $input['total_attendance'] ?? 0,
            ':first_time_visitors' => $input['first_time_visitors'] ?? 0,
            ':children_count' => $input['children_count'] ?? 0,
            ':adults_count' => $input['adults_count'] ?? 0,
            ':seniors_count' => $input['seniors_count'] ?? 0,
            ':notes' => $input['notes'] ?? null
        ]);
        
        $attendanceId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Attendance recorded successfully',
            'data' => ['id' => $attendanceId]
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addBulkAttendance() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['attendance_data']) || !is_array($input['attendance_data'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Attendance data array is required']);
            return;
        }
        
        $pdo->beginTransaction();
        
        $sql = "INSERT INTO service_attendance 
                (service_id, service_date, total_attendance, first_time_visitors, children_count, adults_count, seniors_count, notes)
                VALUES (:service_id, :service_date, :total_attendance, :first_time_visitors, :children_count, :adults_count, :seniors_count, :notes)
                ON DUPLICATE KEY UPDATE
                total_attendance = VALUES(total_attendance),
                first_time_visitors = VALUES(first_time_visitors),
                children_count = VALUES(children_count),
                adults_count = VALUES(adults_count),
                seniors_count = VALUES(seniors_count),
                notes = VALUES(notes),
                updated_at = CURRENT_TIMESTAMP";
        
        $stmt = $pdo->prepare($sql);
        $successCount = 0;
        
        foreach ($input['attendance_data'] as $data) {
            try {
                $stmt->execute([
                    ':service_id' => $data['service_id'],
                    ':service_date' => $data['service_date'],
                    ':total_attendance' => $data['total_attendance'] ?? 0,
                    ':first_time_visitors' => $data['first_time_visitors'] ?? 0,
                    ':children_count' => $data['children_count'] ?? 0,
                    ':adults_count' => $data['adults_count'] ?? 0,
                    ':seniors_count' => $data['seniors_count'] ?? 0,
                    ':notes' => $data['notes'] ?? null
                ]);
                $successCount++;
            } catch(PDOException $e) {
                // Log error but continue with other records
                error_log("Error adding attendance record: " . $e->getMessage());
            }
        }
        
        $pdo->commit();
        
        echo json_encode([
            'success' => true,
            'message' => "Successfully recorded $successCount attendance records",
            'data' => ['count' => $successCount]
        ]);
        
    } catch(PDOException $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateAttendance() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $_GET['id'] ?? '';
        
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Attendance ID is required']);
            return;
        }
        
        $sql = "UPDATE service_attendance SET
                total_attendance = :total_attendance,
                first_time_visitors = :first_time_visitors,
                children_count = :children_count,
                adults_count = :adults_count,
                seniors_count = :seniors_count,
                notes = :notes,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $id,
            ':total_attendance' => $input['total_attendance'] ?? 0,
            ':first_time_visitors' => $input['first_time_visitors'] ?? 0,
            ':children_count' => $input['children_count'] ?? 0,
            ':adults_count' => $input['adults_count'] ?? 0,
            ':seniors_count' => $input['seniors_count'] ?? 0,
            ':notes' => $input['notes'] ?? null
        ]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Attendance updated successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Attendance record not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteAttendance() {
    global $pdo;
    
    try {
        $id = $_GET['id'] ?? '';
        
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Attendance ID is required']);
            return;
        }
        
        $sql = "DELETE FROM service_attendance WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Attendance record deleted successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Attendance record not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>

