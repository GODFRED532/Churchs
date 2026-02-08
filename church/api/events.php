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
        getEventsSummary();
        break;
    case 'POST':
        addEvent();
        break;
    case 'PUT':
        updateEvent();
        break;
    case 'DELETE':
        deleteEvent();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getEventsSummary() {
    global $pdo;
    
    try {
        // Get current week and month
        $currentWeek = date('Y-W');
        $currentMonth = date('Y-m');
        
        // Get counts for each event type (active events)
        $typeCounts = [
            'regular_services' => 0,  // Default to zero when no data
            'special_events' => 0,
            'ministry_events' => 0,
            'community_events' => 0
        ];
        
        // Try to get actual counts from database if events table exists
        try {
            $sql = "SELECT 
                type,
                COUNT(*) as count
                FROM events 
                WHERE status IN ('confirmed', 'planned')
                GROUP BY type";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute();
            $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($results as $row) {
                switch($row['type']) {
                    case 'regular':
                        $typeCounts['regular_services'] = $row['count'];
                        break;
                    case 'special':
                        $typeCounts['special_events'] = $row['count'];
                        break;
                    case 'ministry':
                        $typeCounts['ministry_events'] = $row['count'];
                        break;
                    case 'community':
                        $typeCounts['community_events'] = $row['count'];
                        break;
                }
            }
        } catch(PDOException $e) {
            // Events table doesn't exist yet, use default values
            // This is expected for now
        }
        
        // Get summary data (default to zero when no data)
        $summary = [
            'this_week' => 0,
            'this_month' => 0,
            'total_attendance' => 0,
            'active_events' => 0
        ];
        
        // Try to get actual summary from database if events table exists
        try {
            $sql = "SELECT 
                COUNT(*) as total_events
                FROM events 
                WHERE status IN ('confirmed', 'planned')";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result) {
                $summary['active_events'] = $result['total_events'];
            }
            
            // Get this week's events
            $weekSql = "SELECT COUNT(*) as count
                FROM events 
                WHERE YEARWEEK(date) = YEARWEEK(NOW())
                AND status IN ('confirmed', 'planned')";
            
            $weekStmt = $pdo->prepare($weekSql);
            $weekStmt->execute();
            $weekResult = $weekStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($weekResult) {
                $summary['this_week'] = $weekResult['count'] ?: 0;
            }
            
            // Get this month's events
            $monthSql = "SELECT COUNT(*) as count
                FROM events 
                WHERE DATE_FORMAT(date, '%Y-%m') = :current_month
                AND status IN ('confirmed', 'planned')";
            
            $monthStmt = $pdo->prepare($monthSql);
            $monthStmt->execute([':current_month' => $currentMonth]);
            $monthResult = $monthStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($monthResult) {
                $summary['this_month'] = $monthResult['count'] ?: 0;
            }
            
        } catch(PDOException $e) {
            // Events table doesn't exist yet, use default values
            // This is expected for now
        }
        
        $response = [
            'success' => true,
            'data' => $typeCounts,
            'summary' => $summary,
            'period' => $currentMonth
        ];
        
        echo json_encode($response);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addEvent() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        if (empty($input['title']) || empty($input['type']) || empty($input['event_date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Title, type, and event date are required']);
            return;
        }
        
        $sql = "INSERT INTO events (title, description, type, event_date, start_time, end_time, location, attendance, status, created_at) 
                VALUES (:title, :description, :type, :event_date, :start_time, :end_time, :location, :attendance, :status, NOW())";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':title' => $input['title'],
            ':description' => $input['description'] ?? null,
            ':type' => $input['type'],
            ':event_date' => $input['event_date'],
            ':start_time' => $input['start_time'] ?? null,
            ':end_time' => $input['end_time'] ?? null,
            ':location' => $input['location'] ?? null,
            ':attendance' => $input['attendance'] ?? 0,
            ':status' => $input['status'] ?? 'active'
        ]);
        
        $eventId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Event added successfully',
            'id' => $eventId
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateEvent() {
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
                title = :title, 
                description = :description, 
                type = :type, 
                event_date = :event_date, 
                start_time = :start_time, 
                end_time = :end_time, 
                location = :location, 
                attendance = :attendance, 
                status = :status,
                updated_at = NOW()
                WHERE id = :id";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $eventId,
            ':title' => $input['title'],
            ':description' => $input['description'] ?? null,
            ':type' => $input['type'],
            ':event_date' => $input['event_date'],
            ':start_time' => $input['start_time'] ?? null,
            ':end_time' => $input['end_time'] ?? null,
            ':location' => $input['location'] ?? null,
            ':attendance' => $input['attendance'] ?? 0,
            ':status' => $input['status']
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Event updated successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteEvent() {
    global $pdo;
    
    try {
        $eventId = $_GET['id'] ?? null;
        
        if (!$eventId) {
            http_response_code(400);
            echo json_encode(['error' => 'Event ID is required']);
            return;
        }
        
        $sql = "DELETE FROM events WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $eventId]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Event deleted successfully'
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
