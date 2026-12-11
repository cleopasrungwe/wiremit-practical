# Wiremit Practical – Money Transfer API

A money transfer service developed as part of the Wiremit Graduate Trainee Engineering Take-Home Practical.

The API allows customers to create, retrieve, cancel and list money transfers. It uses USD and calculates a 3% transfer fee with a minimum fee of $2.00.


## Demo Login Credentials

Use the following sample accounts to access the Wiremit frontend demonstration.

| Demo User | Email Address | Password |
|---|---|---|
| User 1 | john@example.com | Any password |
| User 2 | mary@example.com | Any password |
| User 3 | peter@example.com | Any password |

**Login Instructions:**
1. Start the application using Docker Compose.
2. Open the frontend in your browser.
3. Enter one of the demo email addresses above.
4. Enter any non-empty password.
5. Click **Sign In**.

**Note:** These are demonstration accounts. Password authentication is not implemented; the frontend checks whether the email belongs to a registered demo customer. No real money is transferred.

## Technology Stack

- Python 3.12
- FastAPI
- PostgreSQL 17
- SQLAlchemy
- Pydantic
- Pytest
- Docker and Docker Compose
- GitHub Actions

## Features

- Customer, recipient and transfer database tables.
- Database constraints and relationships.
- Transfer fee calculation.
- Create a transfer.
- Retrieve a transfer by ID.
- Cancel pending transfers.
- List customer transfers, newest first.
- Filter customer transfers by status.
- Input validation and clear error responses.
- Automated unit and API tests.
- Docker-based development environment.
- GitHub Actions continuous integration.

## Transfer Fee Rules

The transfer fee is calculated as:

`Fee = max(3% of transfer amount, USD 2.00)`

The accepted transfer amount is between USD 10.00 and USD 1,000.00.

| Transfer amount | Fee |
|---:|---:|
| $10.00 | $2.00 |
| $50.00 | $2.00 |
| $66.67 | $2.00 |
| $100.00 | $3.00 |
| $1,000.00 | $30.00 |

The fee is rounded to two decimal places.

## Project Structure

```text
wiremit-practical/
├── app/
│   ├── routes/
│   │   ├── __init__.py
│   │   └── transfers.py
│   ├── database.py
│   ├── fees.py
│   ├── main.py
│   ├── models.py
│   └── schemas.py
├── database/
│   ├── schema.sql
│   └── queries.sql
├── tests/
│   ├── test_api.py
│   └── test_fees.py
├── .github/
│   └── workflows/
│       └── tests.yml
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── requirements.txt
└── README.md
```

## Running the Project with Docker

### Requirements

- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/cleopasrungwe/wiremit-practical.git
cd wiremit-practical
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

The example configuration uses development credentials. Change them if using this project outside a local development environment.

### 3. Start the application

```bash
docker compose up --build -d
```

Docker Compose starts PostgreSQL and the FastAPI application. PostgreSQL loads the database schema and sample data during its initialisation.

### 4. Check running services

```bash
docker compose ps
```

### 5. Access the API

- API: http://localhost:8000
- Interactive Swagger documentation: http://localhost:8000/docs
- Health check: http://localhost:8000/health

The PostgreSQL database is exposed on host port `5433` to avoid conflicts with other local PostgreSQL containers. The API connects to PostgreSQL internally through Docker on port `5432`.

### 6. Stop the application

```bash
docker compose down
```

To remove the database volume and reset the sample database:

```bash
docker compose down -v
docker compose up --build -d
```

**Warning:** Removing the volume deletes the database data.

## API Endpoints

| Method | Endpoint | Description |
|---|


## My Career Focus: Backend Engineering

My primary area of interest is **Backend Engineering**, particularly building reliable, secure, and scalable systems that solve real-world problems.

Through this project, I have developed an interest in:

- Designing and developing RESTful APIs using Python and FastAPI.
- Database design, PostgreSQL, SQLAlchemy, and data management.
- Building reliable transaction and payment processing systems.
- Backend validation, error handling, and application security.
- Writing automated tests and maintaining code quality.
- Designing scalable backend services and integrating different systems.

I am particularly interested in growing my skills in **fintech backend systems**, including payment infrastructure, money transfers, transaction processing, and financial services.

My long-term goal is to become a strong Backend Engineer while continuously learning, contributing to production-level systems, and developing solutions that have a meaningful impact.