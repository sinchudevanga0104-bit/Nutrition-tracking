-- ============================================================================
-- NutriTrack AI - Relational Database Schema (MySQL 8.0+)
-- Aligns with SQLAlchemy ORM models in backend/app/models/
-- ============================================================================

CREATE DATABASE IF NOT EXISTS nutritrack_db;
USE nutritrack_db;

-- 1. Users Table (Parents, Nutritionists, and Admins)
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('parent', 'nutritionist', 'admin') DEFAULT 'parent',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Children Table (Child profiles linked to parent users)
CREATE TABLE IF NOT EXISTS children (
    child_id INT AUTO_INCREMENT PRIMARY KEY,
    parent_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    dob DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    blood_group VARCHAR(5),
    food_allergies TEXT,
    food_preferences TEXT,
    activity_level ENUM('Low', 'Moderate', 'High') DEFAULT 'Moderate',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_children_parent (parent_id)
);

-- 3. Food Database Table (Nutritional values per serving + optional barcode)
CREATE TABLE IF NOT EXISTS foods (
    food_id INT AUTO_INCREMENT PRIMARY KEY,
    food_name VARCHAR(150) NOT NULL,
    category VARCHAR(50),
    serving_size VARCHAR(50),
    calories DECIMAL(6,2) DEFAULT 0.00,
    protein DECIMAL(6,2) DEFAULT 0.00,
    carbohydrates DECIMAL(6,2) DEFAULT 0.00,
    fat DECIMAL(6,2) DEFAULT 0.00,
    fiber DECIMAL(6,2) DEFAULT 0.00,
    calcium DECIMAL(6,2) DEFAULT 0.00,
    iron DECIMAL(6,2) DEFAULT 0.00,
    vitamin_a DECIMAL(6,2) DEFAULT 0.00,
    vitamin_c DECIMAL(6,2) DEFAULT 0.00,
    barcode VARCHAR(50) NULL,
    CONSTRAINT chk_foods_non_negative CHECK (
        calories >= 0 AND protein >= 0 AND carbohydrates >= 0 AND fat >= 0
    ),
    INDEX idx_foods_name (food_name),
    INDEX idx_foods_barcode (barcode)
);

-- 4. Meals Table (Daily meal slots per child)
CREATE TABLE IF NOT EXISTS meals (
    meal_id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    meal_type ENUM('Breakfast', 'Lunch', 'Snacks', 'Dinner') NOT NULL,
    meal_date DATE NOT NULL,
    total_calories DECIMAL(6,2) DEFAULT 0.00,
    total_protein DECIMAL(6,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (child_id) REFERENCES children(child_id) ON DELETE CASCADE,
    CONSTRAINT chk_meals_totals_non_negative CHECK (
        total_calories >= 0 AND total_protein >= 0
    ),
    INDEX idx_meals_child_date (child_id, meal_date)
);

-- 5. Meal Items Table (Line items belonging to a meal)
CREATE TABLE IF NOT EXISTS meal_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    meal_id INT NOT NULL,
    food_id INT NOT NULL,
    quantity DECIMAL(6,2) NOT NULL DEFAULT 1.00, -- e.g., 1.5 servings
    FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE,
    FOREIGN KEY (food_id) REFERENCES foods(food_id),
    CONSTRAINT chk_meal_items_positive_qty CHECK (quantity > 0)
);

-- 6. Growth Records Table (Height, Weight, and calculated BMI)
CREATE TABLE IF NOT EXISTS growth_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    record_date DATE NOT NULL,
    height DECIMAL(5,2) NOT NULL, -- in cm
    weight DECIMAL(5,2) NOT NULL, -- in kg
    bmi DECIMAL(5,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (child_id) REFERENCES children(child_id) ON DELETE CASCADE,
    CONSTRAINT chk_growth_positive_metrics CHECK (
        height > 0 AND weight > 0 AND bmi > 0
    ),
    INDEX idx_growth_child_date (child_id, record_date)
);

-- 7. Water Logs Table (Daily hydration entries per child)
CREATE TABLE IF NOT EXISTS water_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    log_date DATE NOT NULL,
    amount_ml INT NOT NULL DEFAULT 200,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (child_id) REFERENCES children(child_id) ON DELETE CASCADE,
    CONSTRAINT chk_water_logs_positive_amount CHECK (amount_ml > 0),
    INDEX idx_water_logs_child_date (child_id, log_date)
);

-- 8. Water Goals Table (Per-child hydration target & reminder schedule)
CREATE TABLE IF NOT EXISTS water_goals (
    goal_id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL UNIQUE,
    daily_target_ml INT NOT NULL DEFAULT 1500,
    reminder_enabled BOOLEAN DEFAULT TRUE,
    reminder_interval_hours INT DEFAULT 2,
    start_time VARCHAR(10) DEFAULT '08:00',
    end_time VARCHAR(10) DEFAULT '20:00',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (child_id) REFERENCES children(child_id) ON DELETE CASCADE,
    CONSTRAINT chk_water_goals_valid CHECK (
        daily_target_ml > 0 AND reminder_interval_hours >= 1
    )
);

-- 9. Daily Nutrition Records Table (Aggregated daily nutrition snapshots)
CREATE TABLE IF NOT EXISTS nutrition_records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    record_date DATE NOT NULL,
    total_calories DECIMAL(8,2) DEFAULT 0,
    total_protein DECIMAL(8,2) DEFAULT 0,
    total_carbs DECIMAL(8,2) DEFAULT 0,
    total_fat DECIMAL(8,2) DEFAULT 0,
    water_intake_ml INT DEFAULT 0,
    nutrition_score INT DEFAULT 0,
    UNIQUE KEY unique_child_date (child_id, record_date),
    FOREIGN KEY (child_id) REFERENCES children(child_id) ON DELETE CASCADE
);

-- 10. Recommendations Table (AI or Nutritionist dietary/activity guidance)
CREATE TABLE IF NOT EXISTS recommendations (
    recommendation_id INT AUTO_INCREMENT PRIMARY KEY,
    child_id INT NOT NULL,
    generated_by INT, -- NULL if AI, user_id if Nutritionist
    content TEXT NOT NULL,
    type ENUM('Food', 'Activity', 'General') DEFAULT 'General',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (child_id) REFERENCES children(child_id) ON DELETE CASCADE,
    FOREIGN KEY (generated_by) REFERENCES users(user_id),
    INDEX idx_recommendations_child (child_id)
);

-- 11. Notifications Table (User alerts and reminders)
CREATE TABLE IF NOT EXISTS notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 12. Audit Logs Table (Security and activity audit trail)
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(255) NOT NULL,
    details TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
);
