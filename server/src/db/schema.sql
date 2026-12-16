-- ============================================================
--  Nash Présence — Schéma de la base de données (MySQL / MariaDB)
-- ============================================================
CREATE DATABASE IF NOT EXISTS nash_presence
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nash_presence;

-- Comptes de connexion
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name     VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- Classes (pour les élèves)
CREATE TABLE IF NOT EXISTS classes (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(80) NOT NULL,
  level         VARCHAR(50) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_classes_name (name)
) ENGINE=InnoDB;

-- Élèves
CREATE TABLE IF NOT EXISTS students (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  matricule     VARCHAR(40) NOT NULL,
  first_name    VARCHAR(80) NOT NULL,
  last_name     VARCHAR(80) NOT NULL,
  gender        ENUM('M', 'F') NOT NULL DEFAULT 'M',
  birth_date    DATE NULL,
  class_id      INT UNSIGNED NOT NULL,
  guardian_name VARCHAR(120) NULL,
  guardian_phone VARCHAR(40) NULL,
  email         VARCHAR(160) NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_matricule (matricule),
  KEY idx_students_class (class_id),
  CONSTRAINT fk_students_class FOREIGN KEY (class_id) REFERENCES classes (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Personnel (enseignants et administratifs)
CREATE TABLE IF NOT EXISTS staff (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  matricule   VARCHAR(40) NOT NULL,
  first_name  VARCHAR(80) NOT NULL,
  last_name   VARCHAR(80) NOT NULL,
  gender      ENUM('M', 'F') NOT NULL DEFAULT 'M',
  role_title  VARCHAR(100) NOT NULL,
  department  VARCHAR(100) NOT NULL,
  email       VARCHAR(160) NULL,
  phone       VARCHAR(40) NULL,
  hire_date   DATE NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_staff_matricule (matricule),
  KEY idx_staff_department (department)
) ENGINE=InnoDB;

-- Formations
CREATE TABLE IF NOT EXISTS formations (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  title       VARCHAR(160) NOT NULL,
  trainer     VARCHAR(120) NULL,
  description TEXT NULL,
  start_date  DATE NULL,
  end_date    DATE NULL,
  status      ENUM('a_venir', 'en_cours', 'terminee') NOT NULL DEFAULT 'en_cours',
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- Participants aux formations
CREATE TABLE IF NOT EXISTS trainees (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  matricule    VARCHAR(40) NOT NULL,
  first_name   VARCHAR(80) NOT NULL,
  last_name    VARCHAR(80) NOT NULL,
  gender       ENUM('M', 'F') NOT NULL DEFAULT 'M',
  formation_id INT UNSIGNED NOT NULL,
  company      VARCHAR(140) NULL,
  email        VARCHAR(160) NULL,
  phone        VARCHAR(40) NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_trainees_matricule (matricule),
  KEY idx_trainees_formation (formation_id),
  CONSTRAINT fk_trainees_formation FOREIGN KEY (formation_id) REFERENCES formations (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Présences (une ligne par entité et par jour)
CREATE TABLE IF NOT EXISTS attendance (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  entity_type     ENUM('student', 'staff', 'trainee') NOT NULL,
  entity_id       INT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  status          ENUM('present', 'late', 'absent', 'excused') NOT NULL,
  note            VARCHAR(255) NULL,
  recorded_by     INT UNSIGNED NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attendance_entity_date (entity_type, entity_id, attendance_date),
  KEY idx_attendance_date (attendance_date),
  KEY idx_attendance_recorded_by (recorded_by),
  CONSTRAINT fk_attendance_user FOREIGN KEY (recorded_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;
