-- Church Management System Database Schema
-- Created for MySQL/MariaDB

-- Create database
CREATE DATABASE IF NOT EXISTS church_management;
USE church_management;

-- Members table
CREATE TABLE members (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255),
    status ENUM('active', 'visitor', 'prospect', 'inactive', 'transferred') NOT NULL DEFAULT 'visitor',
    join_date DATE NOT NULL,
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Announcements table
CREATE TABLE announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    type ENUM('service', 'event', 'general', 'urgent') NOT NULL,
    content TEXT NOT NULL,
    date DATE NOT NULL,
    status ENUM('active', 'draft', 'archived') NOT NULL DEFAULT 'draft',
    priority ENUM('normal', 'high', 'urgent') NOT NULL DEFAULT 'normal',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Financial entries table (unified for all financial types)
CREATE TABLE financial_entries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('tithe', 'offering', 'dues', 'special') NOT NULL,
    service_date DATE,
    amount DECIMAL(10,2) NOT NULL,
    usher VARCHAR(255),
    member_name VARCHAR(255),
    donor_name VARCHAR(255),
    purpose VARCHAR(255),
    payment_date DATE,
    status ENUM('Paid', 'Pending', 'Overdue') DEFAULT 'Paid',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Events table (unified for all event types)
CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type ENUM('regular', 'special', 'ministry', 'community') NOT NULL,
    date DATE NOT NULL,
    time TIME NOT NULL,
    location VARCHAR(255) NOT NULL,
    status ENUM('planned', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'planned',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Users table for authentication
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff', 'viewer') NOT NULL DEFAULT 'staff',
    full_name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default admin user (password: admin123)
INSERT INTO users (username, email, password_hash, role, full_name) VALUES 
('admin', 'admin@church.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'System Administrator');

-- Insert sample data
INSERT INTO members (name, phone, email, status, join_date, address) VALUES
('John Smith', '555-0101', 'john@email.com', 'active', '2023-01-15', '123 Main St, City, State'),
('Mary Johnson', '555-0102', 'mary@email.com', 'active', '2023-02-20', '456 Oak Ave, City, State'),
('David Brown', '555-0103', 'david@email.com', 'visitor', '2024-01-10', '789 Pine Rd, City, State'),
('Sarah Wilson', '555-0104', 'sarah@email.com', 'prospect', '2024-01-05', '321 Elm St, City, State');

INSERT INTO announcements (title, type, content, date, status, priority) VALUES
('Sunday Service Reminder', 'service', 'Join us this Sunday at 10:00 AM for our weekly worship service.', '2024-01-21', 'active', 'normal'),
('Youth Camp Registration', 'event', 'Registration for summer youth camp is now open. Contact the youth ministry for details.', '2024-01-25', 'active', 'high'),
('Building Fund Update', 'general', 'Thank you for your generous contributions to our building fund. We are making great progress!', '2024-01-20', 'active', 'normal'),
('Emergency Meeting', 'urgent', 'Emergency church board meeting scheduled for this Friday at 7:00 PM.', '2024-01-22', 'active', 'urgent');

INSERT INTO financial_entries (type, service_date, amount, usher, notes) VALUES
('tithe', '2024-01-21', 2500.00, 'John Smith', 'Sunday morning tithe collection'),
('offering', '2024-01-21', 1800.50, 'Mary Johnson', 'Sunday morning offering'),
('tithe', '2024-01-14', 2200.00, 'David Brown', 'Sunday morning tithe collection'),
('offering', '2024-01-14', 1650.25, 'Sarah Wilson', 'Sunday morning offering');

INSERT INTO financial_entries (type, member_name, amount, payment_date, status, notes) VALUES
('dues', 'John Smith', 50.00, '2024-01-15', 'Paid', 'Monthly membership dues'),
('dues', 'Mary Johnson', 50.00, '2024-01-15', 'Paid', 'Monthly membership dues'),
('dues', 'David Brown', 50.00, '2024-01-20', 'Pending', 'Monthly membership dues'),
('dues', 'Sarah Wilson', 50.00, '2024-01-10', 'Overdue', 'Monthly membership dues');

INSERT INTO financial_entries (type, donor_name, amount, purpose, payment_date, notes) VALUES
('special', 'John Smith', 500.00, 'Building Fund', '2024-01-15', 'Special contribution for building fund'),
('special', 'Mary Johnson', 300.00, 'Mission Trip', '2024-01-18', 'Support for youth mission trip'),
('special', 'Anonymous', 1000.00, 'General Fund', '2024-01-20', 'Anonymous special giving');

INSERT INTO events (name, type, date, time, location, status, description) VALUES
('Sunday Morning Service', 'regular', '2024-01-21', '10:00:00', 'Main Sanctuary', 'planned', 'Weekly Sunday morning worship service'),
('Sunday Evening Service', 'regular', '2024-01-21', '18:00:00', 'Main Sanctuary', 'planned', 'Weekly Sunday evening worship service'),
('Wednesday Prayer Meeting', 'regular', '2024-01-24', '19:00:00', 'Fellowship Hall', 'planned', 'Mid-week prayer and Bible study'),
('Christmas Service', 'special', '2024-12-25', '10:00:00', 'Main Sanctuary', 'planned', 'Special Christmas celebration service'),
('Easter Service', 'special', '2024-03-31', '10:00:00', 'Main Sanctuary', 'planned', 'Easter Sunday celebration'),
('Youth Camp', 'ministry', '2024-06-15', '09:00:00', 'Camp Ground', 'planned', 'Annual youth summer camp'),
('Women\'s Conference', 'ministry', '2024-03-08', '09:00:00', 'Fellowship Hall', 'confirmed', 'Annual women\'s ministry conference'),
('Food Drive', 'community', '2024-02-10', '09:00:00', 'Church Parking', 'planned', 'Community food drive event'),
('Community Outreach', 'community', '2024-03-15', '10:00:00', 'City Center', 'planned', 'Community outreach program');
