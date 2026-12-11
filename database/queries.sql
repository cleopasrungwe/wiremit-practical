
-- Wiremit Practical: Sample Data

INSERT INTO customers (first_name, last_name, email)
VALUES
('John', 'Moyo', 'john@example.com'),
('Mary', 'Dube', 'mary@example.com'),
('Peter', 'Ndlovu', 'peter@example.com');

INSERT INTO recipients (customer_id, first_name, last_name, phone)
VALUES
(1, 'Alice', 'Moyo', '+263771111111'),
(1, 'David', 'Moyo', '+263772222222'),
(2, 'Grace', 'Dube', '+263773333333'),
(3, 'James', 'Ndlovu', '+263774444444');

INSERT INTO transfers
(customer_id, recipient_id, amount, fee, total, status, created_at)
VALUES
(1, 1, 50.00, 2.00, 52.00, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '2 hours'),
(1, 2, 100.00, 3.00, 103.00, 'PAID', CURRENT_TIMESTAMP - INTERVAL '5 days'),
(1, 1, 200.00, 6.00, 206.00, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '30 minutes'),
(1, 2, 10.00, 2.00, 12.00, 'FAILED', CURRENT_TIMESTAMP - INTERVAL '15 days'),
(2, 3, 75.00, 2.25, 77.25, 'PAID', CURRENT_TIMESTAMP - INTERVAL '3 days'),
(2, 3, 500.00, 15.00, 515.00, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '3 hours'),
(2, 3, 1000.00, 30.00, 1030.00, 'CANCELLED', CURRENT_TIMESTAMP - INTERVAL '20 days'),
(3, 4, 25.00, 2.00, 27.00, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '4 hours'),
(3, 4, 150.00, 4.50, 154.50, 'PAID', CURRENT_TIMESTAMP - INTERVAL '2 days'),
(3, 4, 300.00, 9.00, 309.00, 'FAILED', CURRENT_TIMESTAMP - INTERVAL '10 days');


-- Query A: PENDING transfers older than one hour,
-- including customer and recipient names.

SELECT
    t.id AS transfer_id,
    c.first_name || ' ' || c.last_name AS customer_name,
    r.first_name || ' ' || r.last_name AS recipient_name,
    t.amount,
    t.fee,
    t.total,
    t.created_at
FROM transfers t
JOIN customers c ON c.id = t.customer_id
JOIN recipients r ON r.id = t.recipient_id
WHERE t.status = 'PENDING'
  AND t.created_at < CURRENT_TIMESTAMP - INTERVAL '1 hour'
ORDER BY t.created_at ASC;


-- Query B: Total amount and fees per customer
-- for the current month, highest total amount first.

SELECT
    c.id AS customer_id,
    c.first_name || ' ' || c.last_name AS customer_name,
    COALESCE(SUM(t.amount), 0) AS total_amount,
    COALESCE(SUM(t.fee), 0) AS total_fees
FROM customers c
JOIN transfers t ON t.customer_id = c.id
WHERE t.created_at >= DATE_TRUNC('month', CURRENT_TIMESTAMP)
  AND t.created_at < DATE_TRUNC('month', CURRENT_TIMESTAMP)
                      + INTERVAL '1 month'
GROUP BY c.id, c.first_name, c.last_name
ORDER BY total_amount DESC;


-- Query C: Customers who have never sent a transfer.

SELECT
    c.id,
    c.first_name,
    c.last_name,
    c.email
FROM customers c
LEFT JOIN transfers t ON t.customer_id = c.id
WHERE t.id IS NULL
ORDER BY c.id;
