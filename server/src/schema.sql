CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(120) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'staff'
);

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  description TEXT,
  price DECIMAL(12,2) NOT NULL DEFAULT 0,
  category ENUM('principal','alternativa','adicional') NOT NULL DEFAULT 'principal',
  image_hint VARCHAR(80),
  image_url VARCHAR(500),
  stock INT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS supplies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  unit ENUM('metro','kilo') NOT NULL,
  stock_qty DECIMAL(12,3) NOT NULL DEFAULT 0,
  used_qty DECIMAL(12,3) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sales (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(180) NOT NULL,
  sale_date DATE NOT NULL,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  adelantado DECIMAL(12,2) NOT NULL DEFAULT 0,
  cancelado DECIMAL(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  items_json JSON
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(180) NOT NULL,
  order_date DATE NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'abierto',
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  items_json JSON
);

CREATE TABLE IF NOT EXISTS quotes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_name VARCHAR(180) NOT NULL,
  client_email VARCHAR(190) NULL,
  client_phone VARCHAR(80) NULL,
  quote_date DATE NOT NULL,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  items_json JSON,
  order_id INT NULL,
  public_token VARCHAR(64) NULL UNIQUE,
  source VARCHAR(40) NOT NULL DEFAULT 'panel',
  payment_status VARCHAR(40) NOT NULL DEFAULT 'unpaid',
  mp_preference_id VARCHAR(80) NULL,
  mp_payment_id VARCHAR(80) NULL,
  mp_init_point TEXT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  k VARCHAR(80) PRIMARY KEY,
  v TEXT NOT NULL
);
