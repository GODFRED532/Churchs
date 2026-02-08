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
                getAnnouncementsList();
                break;
            case 'get':
                getAnnouncement();
                break;
            case 'stats':
                getAnnouncementStats();
                break;
            default:
                getAnnouncementsList();
                break;
        }
        break;
    case 'POST':
        switch($action) {
            case 'add':
                addAnnouncement();
                break;
            case 'bulk':
                addBulkAnnouncements();
                break;
            default:
                addAnnouncement();
                break;
        }
        break;
    case 'PUT':
        updateAnnouncement();
        break;
    case 'DELETE':
        deleteAnnouncement();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function getAnnouncementsList() {
    global $pdo;
    
    try {
        $page = $_GET['page'] ?? 1;
        $limit = $_GET['limit'] ?? 50;
        $offset = ($page - 1) * $limit;
        
        $type = $_GET['type'] ?? '';
        $status = $_GET['status'] ?? '';
        $priority = $_GET['priority'] ?? '';
        $search = $_GET['search'] ?? '';
        $dateFrom = $_GET['date_from'] ?? '';
        $dateTo = $_GET['date_to'] ?? '';
        
        $whereConditions = [];
        $params = [];
        
        if ($type) {
            $whereConditions[] = "type = :type";
            $params[':type'] = $type;
        }
        
        if ($status) {
            $whereConditions[] = "status = :status";
            $params[':status'] = $status;
        }
        
        if ($priority) {
            $whereConditions[] = "priority = :priority";
            $params[':priority'] = $priority;
        }
        
        if ($search) {
            $whereConditions[] = "(title LIKE :search OR content LIKE :search)";
            $params[':search'] = '%' . $search . '%';
        }
        
        if ($dateFrom) {
            $whereConditions[] = "date >= :date_from";
            $params[':date_from'] = $dateFrom;
        }
        
        if ($dateTo) {
            $whereConditions[] = "date <= :date_to";
            $params[':date_to'] = $dateTo;
        }
        
        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
        
        $sql = "SELECT 
                    id,
                    title,
                    type,
                    content,
                    date,
                    status,
                    priority,
                    notes,
                    created_at,
                    updated_at
                FROM announcements
                $whereClause
                ORDER BY 
                    CASE priority 
                        WHEN 'urgent' THEN 1 
                        WHEN 'high' THEN 2 
                        WHEN 'normal' THEN 3 
                    END,
                    date DESC,
                    created_at DESC
                LIMIT :limit OFFSET :offset";
        
        $stmt = $pdo->prepare($sql);
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
        
        $announcements = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM announcements $whereClause";
        $countStmt = $pdo->prepare($countSql);
        foreach ($params as $key => $value) {
            $countStmt->bindValue($key, $value);
        }
        $countStmt->execute();
        $total = $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        echo json_encode([
            'success' => true,
            'data' => $announcements,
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

function getAnnouncement() {
    global $pdo;
    $id = $_GET['id'] ?? '';
    
    if (!$id) {
        http_response_code(400);
        echo json_encode(['error' => 'Announcement ID is required']);
        return;
    }
    
    try {
        $sql = "SELECT * FROM announcements WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        $announcement = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($announcement) {
            echo json_encode(['success' => true, 'data' => $announcement]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Announcement not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function getAnnouncementStats() {
    global $pdo;
    
    try {
        $dateFrom = $_GET['date_from'] ?? '';
        $dateTo = $_GET['date_to'] ?? '';
        
        $whereConditions = [];
        $params = [];
        
        if ($dateFrom) {
            $whereConditions[] = "date >= :date_from";
            $params[':date_from'] = $dateFrom;
        }
        
        if ($dateTo) {
            $whereConditions[] = "date <= :date_to";
            $params[':date_to'] = $dateTo;
        }
        
        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';
        
        // Get basic stats
        $statsSql = "SELECT 
                        COUNT(*) as total_announcements,
                        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_announcements,
                        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_announcements,
                        SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END) as archived_announcements,
                        SUM(CASE WHEN priority = 'urgent' THEN 1 ELSE 0 END) as urgent_announcements,
                        SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) as high_priority_announcements,
                        SUM(CASE WHEN type = 'service' THEN 1 ELSE 0 END) as service_announcements,
                        SUM(CASE WHEN type = 'event' THEN 1 ELSE 0 END) as event_announcements,
                        SUM(CASE WHEN type = 'general' THEN 1 ELSE 0 END) as general_announcements,
                        SUM(CASE WHEN type = 'urgent' THEN 1 ELSE 0 END) as urgent_type_announcements
                    FROM announcements
                    $whereClause";
        
        $statsStmt = $pdo->prepare($statsSql);
        $statsStmt->execute($params);
        $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
        
        // Get type breakdown
        $typeBreakdownSql = "SELECT 
                                type,
                                COUNT(*) as count,
                                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_count
                            FROM announcements
                            $whereClause
                            GROUP BY type
                            ORDER BY count DESC";
        
        $typeStmt = $pdo->prepare($typeBreakdownSql);
        $typeStmt->execute($params);
        $typeBreakdown = $typeStmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get priority breakdown
        $priorityBreakdownSql = "SELECT 
                                    priority,
                                    COUNT(*) as count
                                FROM announcements
                                $whereClause
                                GROUP BY priority
                                ORDER BY 
                                    CASE priority 
                                        WHEN 'urgent' THEN 1 
                                        WHEN 'high' THEN 2 
                                        WHEN 'normal' THEN 3 
                                    END";
        
        $priorityStmt = $pdo->prepare($priorityBreakdownSql);
        $priorityStmt->execute($params);
        $priorityBreakdown = $priorityStmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => [
                'stats' => $stats,
                'type_breakdown' => $typeBreakdown,
                'priority_breakdown' => $priorityBreakdown
            ]
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addAnnouncement() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        if (empty($input['title']) || empty($input['content']) || empty($input['date'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Title, content, and date are required']);
            return;
        }
        
        $sql = "INSERT INTO announcements 
                (title, type, content, date, status, priority, notes)
                VALUES (:title, :type, :content, :date, :status, :priority, :notes)";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':title' => $input['title'],
            ':type' => $input['type'] ?? 'general',
            ':content' => $input['content'],
            ':date' => $input['date'],
            ':status' => $input['status'] ?? 'draft',
            ':priority' => $input['priority'] ?? 'normal',
            ':notes' => $input['notes'] ?? null
        ]);
        
        $announcementId = $pdo->lastInsertId();
        
        echo json_encode([
            'success' => true,
            'message' => 'Announcement created successfully',
            'data' => ['id' => $announcementId]
        ]);
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function addBulkAnnouncements() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (empty($input['announcements']) || !is_array($input['announcements'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Announcements array is required']);
            return;
        }
        
        $pdo->beginTransaction();
        
        $sql = "INSERT INTO announcements 
                (title, type, content, date, status, priority, notes)
                VALUES (:title, :type, :content, :date, :status, :priority, :notes)";
        
        $stmt = $pdo->prepare($sql);
        $successCount = 0;
        
        foreach ($input['announcements'] as $announcement) {
            try {
                $stmt->execute([
                    ':title' => $announcement['title'],
                    ':type' => $announcement['type'] ?? 'general',
                    ':content' => $announcement['content'],
                    ':date' => $announcement['date'],
                    ':status' => $announcement['status'] ?? 'draft',
                    ':priority' => $announcement['priority'] ?? 'normal',
                    ':notes' => $announcement['notes'] ?? null
                ]);
                $successCount++;
            } catch(PDOException $e) {
                // Log error but continue with other records
                error_log("Error adding announcement: " . $e->getMessage());
            }
        }
        
        $pdo->commit();
        
        echo json_encode([
            'success' => true,
            'message' => "Successfully created $successCount announcements",
            'data' => ['count' => $successCount]
        ]);
        
    } catch(PDOException $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function updateAnnouncement() {
    global $pdo;
    
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        $id = $_GET['id'] ?? '';
        
        if (!$id) {
            http_response_code(400);
            echo json_encode(['error' => 'Announcement ID is required']);
            return;
        }
        
        $sql = "UPDATE announcements SET
                title = :title,
                type = :type,
                content = :content,
                date = :date,
                status = :status,
                priority = :priority,
                notes = :notes,
                updated_at = CURRENT_TIMESTAMP
                WHERE id = :id";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            ':id' => $id,
            ':title' => $input['title'],
            ':type' => $input['type'],
            ':content' => $input['content'],
            ':date' => $input['date'],
            ':status' => $input['status'],
            ':priority' => $input['priority'],
            ':notes' => $input['notes'] ?? null
        ]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Announcement updated successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Announcement not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

function deleteAnnouncement() {
    global $pdo;
    $id = $_GET['id'] ?? '';
    
    if (!$id) {
        http_response_code(400);
        echo json_encode(['error' => 'Announcement ID is required']);
        return;
    }
    
    try {
        $sql = "DELETE FROM announcements WHERE id = :id";
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':id' => $id]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode([
                'success' => true,
                'message' => 'Announcement deleted successfully'
            ]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Announcement not found']);
        }
        
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
