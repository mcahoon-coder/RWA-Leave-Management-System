-- Postgres schema
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'employee',
  manager_id INT REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE leave_types (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL
);

CREATE TABLE leave_requests (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) NOT NULL,
  leave_type_id INT REFERENCES leave_types(id) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  hours_requested NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  approver_id INT REFERENCES users(id),
  approver_comment TEXT,
  approval_stage INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  decided_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE leave_balance_changes (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) NOT NULL,
  leave_type_id INT REFERENCES leave_types(id) NOT NULL,
  change NUMERIC NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE approval_flows (
  id SERIAL PRIMARY KEY,
  leave_type_id INT REFERENCES leave_types(id),
  stage INT NOT NULL,
  approver_role TEXT NOT NULL -- e.g., manager, hr, finance
);
