INSERT INTO customers (id, name, email, deletion_scope) VALUES ('11111111-1111-1111-1111-111111111151', 'sample-41', 'sample-42', 'ACTIVE');
INSERT INTO customers (id, name, email, deletion_scope) VALUES ('11111111-1111-1111-1111-111111111156', 'sample-46', 'sample-47', 'ACTIVE');
INSERT INTO customers (id, name, email, deleted_at, deletion_scope) VALUES ('11111111-1111-1111-1111-111111111161', 'sample-51', 'sample-52', '2026-01-15 10:30:00+00:00', '11111111-1111-1111-1111-111111111161');
INSERT INTO orders (id, total, status, customer_id, deletion_scope) VALUES ('11111111-1111-1111-1111-111111111111', 123.45, 'sample', '11111111-1111-1111-1111-111111111151', 'ACTIVE');

