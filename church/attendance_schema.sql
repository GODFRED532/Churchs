-- Attendance Management System Database Schema
-- Add to existing church_management database

USE church_management;

-- Create attendance table
CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_id INT,
    member_id INT,
    attendance_date DATE NOT NULL,
    status ENUM('present', 'absent', 'late', 'excused') NOT NULL DEFAULT 'present',
    check_in_time TIME,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (service_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
    UNIQUE KEY unique_attendance (member_id, attendance_date, service_id)
);

-- Create service_attendance table for tracking service-specific attendance
CREATE TABLE IF NOT EXISTS service_attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    service_id INT NOT NULL,
    service_date DATE NOT NULL,
    total_attendance INT DEFAULT 0,
    first_time_visitors INT DEFAULT 0,
    children_count INT DEFAULT 0,
    adults_count INT DEFAULT 0,
    seniors_count INT DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (service_id) REFERENCES events(id) ON DELETE CASCADE,
    UNIQUE KEY unique_service_attendance (service_id, service_date)
);

-- Insert sample attendance data
INSERT INTO service_attendance (service_id, service_date, total_attendance, first_time_visitors, children_count, adults_count, seniors_count, notes) VALUES
(1, '2024-01-07', 85, 3, 15, 45, 25, 'Regular Sunday service'),
(1, '2024-01-14', 92, 5, 18, 48, 26, 'Sunday service with guest speaker'),
(1, '2024-01-21', 78, 2, 12, 42, 24, 'Regular Sunday service'),
(1, '2024-01-28', 88, 4, 16, 46, 26, 'Sunday service'),
(1, '2024-02-04', 95, 6, 20, 50, 25, 'Sunday service with special music'),
(1, '2024-02-11', 82, 3, 14, 44, 24, 'Regular Sunday service'),
(1, '2024-02-18', 90, 4, 17, 47, 26, 'Sunday service'),
(1, '2024-02-25', 87, 2, 15, 45, 27, 'Regular Sunday service'),
(1, '2024-03-03', 93, 5, 19, 49, 25, 'Sunday service with baptism'),
(1, '2024-03-10', 89, 3, 16, 46, 27, 'Regular Sunday service'),
(1, '2024-03-17', 91, 4, 18, 48, 25, 'Sunday service'),
(1, '2024-03-24', 86, 2, 13, 45, 28, 'Regular Sunday service'),
(1, '2024-03-31', 94, 7, 21, 50, 23, 'Easter Sunday service'),
(1, '2024-04-07', 88, 3, 15, 46, 27, 'Regular Sunday service'),
(1, '2024-04-14', 92, 5, 17, 48, 27, 'Sunday service'),
(1, '2024-04-21', 85, 2, 14, 44, 27, 'Regular Sunday service'),
(1, '2024-04-28', 90, 4, 16, 47, 27, 'Sunday service'),
(1, '2024-05-05', 87, 3, 15, 45, 27, 'Regular Sunday service'),
(1, '2024-05-12', 93, 6, 18, 49, 26, 'Mother\'s Day service'),
(1, '2024-05-19', 89, 3, 16, 46, 27, 'Regular Sunday service'),
(1, '2024-05-26', 91, 4, 17, 47, 27, 'Sunday service'),
(1, '2024-06-02', 88, 2, 15, 45, 28, 'Regular Sunday service'),
(1, '2024-06-09', 94, 5, 19, 50, 25, 'Sunday service with special program'),
(1, '2024-06-16', 86, 3, 14, 44, 28, 'Father\'s Day service'),
(1, '2024-06-23', 92, 4, 17, 48, 27, 'Regular Sunday service'),
(1, '2024-06-30', 90, 3, 16, 47, 27, 'Sunday service'),
(1, '2024-07-07', 87, 2, 15, 45, 27, 'Regular Sunday service'),
(1, '2024-07-14', 89, 4, 16, 46, 27, 'Sunday service'),
(1, '2024-07-21', 91, 3, 17, 47, 27, 'Regular Sunday service'),
(1, '2024-07-28', 88, 2, 15, 45, 28, 'Sunday service'),
(1, '2024-08-04', 93, 5, 18, 49, 26, 'Sunday service with guest choir'),
(1, '2024-08-11', 85, 3, 14, 44, 27, 'Regular Sunday service'),
(1, '2024-08-18', 90, 4, 16, 47, 27, 'Sunday service'),
(1, '2024-08-25', 87, 2, 15, 45, 27, 'Regular Sunday service'),
(1, '2024-09-01', 92, 5, 17, 48, 27, 'Sunday service'),
(1, '2024-09-08', 89, 3, 16, 46, 27, 'Regular Sunday service'),
(1, '2024-09-15', 91, 4, 17, 47, 27, 'Sunday service'),
(1, '2024-09-22', 88, 2, 15, 45, 28, 'Regular Sunday service'),
(1, '2024-09-29', 94, 6, 19, 50, 25, 'Sunday service with special celebration'),
(1, '2024-10-06', 86, 3, 14, 44, 28, 'Regular Sunday service'),
(1, '2024-10-13', 90, 4, 16, 47, 27, 'Sunday service'),
(1, '2024-10-20', 87, 2, 15, 45, 27, 'Regular Sunday service'),
(1, '2024-10-27', 93, 5, 18, 49, 26, 'Sunday service'),
(1, '2024-11-03', 89, 3, 16, 46, 27, 'Regular Sunday service'),
(1, '2024-11-10', 91, 4, 17, 47, 27, 'Sunday service'),
(1, '2024-11-17', 88, 2, 15, 45, 28, 'Regular Sunday service'),
(1, '2024-11-24', 95, 7, 20, 50, 25, 'Thanksgiving service'),
(1, '2024-12-01', 87, 3, 15, 45, 27, 'Regular Sunday service'),
(1, '2024-12-08', 92, 5, 17, 48, 27, 'Sunday service'),
(1, '2024-12-15', 89, 3, 16, 46, 27, 'Regular Sunday service'),
(1, '2024-12-22', 96, 8, 21, 51, 24, 'Christmas service'),
(1, '2024-12-29', 88, 2, 15, 45, 28, 'Regular Sunday service');

