
# StitchLibrary API

## Project Overview

StitchLibrary is a RESTful API designed to help sewing and embroidery enthusiasts organize their sewing patterns, embroidery designs, projects, and material inventory in one centralized system.

The API allows users to create, retrieve, update, and delete records across four primary resources. Projects can be associated with existing sewing patterns and embroidery designs, allowing users to organize and track their creative projects.

This version represents the Minimum Viable Product (MVP) of the StitchLibrary API.

## Features

- Full CRUD operations for four primary resources
- Relational database with Sequelize ORM
- Sewing pattern organization
- Embroidery design organization
- Project planning and progress tracking
- Material inventory management
- Database relationships and constraints
- Input validation
- HTTP request logging
- Centralized error handling
- Automated API testing
- Public API documentation

## Technologies Used

| Technology | Purpose |
| --- | --- |
| Node.js | JavaScript runtime environment |
| Express.js | RESTful API framework |
| SQLite | Relational database |
| Sequelize | Object-relational mapping (ORM) |
| dotenv | Environment variable management |
| CORS | Cross-origin resource sharing |
| Jest | Automated testing framework |
| Supertest | HTTP endpoint testing |
| Postman | Manual API testing and documentation |
| Git and GitHub | Version control |

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/VictoriaGKnight/StitchLibrary.git
cd StitchLibrary
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory of the project.

Add the following environment variables:

```env
PORT=3000
NODE_ENV=development
DB_NAME=stitchlibrary.db
```

The `.env` file is excluded from version control.

### 4. Initialize the Database

```bash
npm run db:setup
```

This command creates the database and its required tables.

### 5. Seed the Database

```bash
npm run db:seed
```

This command populates the database with 20 sample records:

- 4 sewing patterns
- 4 embroidery designs
- 5 projects
- 7 materials

**Warning:** Running the seed command resets the existing database and replaces its records with the sample data.

### 6. Start the Server

```bash
npm start
```

The API will be available at:

```text
http://localhost:3000
```

## Project Structure

```text
StitchLibrary/
├── database/
│   ├── models/
│   │   ├── SewingPattern.js
│   │   ├── EmbroideryDesign.js
│   │   ├── Project.js
│   │   └── Material.js
│   ├── setup.js
│   └── seed.js
├── middleware/
│   ├── logger.js
│   └── errorHandler.js
├── routes/
│   ├── patterns.js
│   ├── designs.js
│   ├── projects.js
│   └── materials.js
├── tests/
│   ├── patterns.test.js
│   ├── designs.test.js
│   ├── projects.test.js
│   ├── materials.test.js
│   └── errorHandler.test.js
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── server.js
```

## Database Design

The database contains four primary tables. Each table includes an automatically generated primary key and creation and update timestamps.

### Sewing Patterns

Stores information about sewing patterns.

| Field | Data Type | Description |
| --- | --- | --- |
| id | Integer | Primary key |
| name | String | Required pattern name |
| category | String | Required pattern category |
| difficulty | String | Beginner, Intermediate, or Advanced |
| fabricRequirements | Text | Required fabric and quantities |
| fileLocation | String | Pattern file location or URL |
| notes | Text | Additional pattern information |

The default difficulty is Beginner.

### Embroidery Designs

Stores information about embroidery design files.

| Field | Data Type | Description |
| --- | --- | --- |
| id | Integer | Primary key |
| name | String | Required design name |
| category | String | Required design category |
| dimensions | String | Design dimensions |
| stitchCount | Integer | Number of stitches |
| fileFormat | String | Required embroidery file format |
| fileLocation | String | Design file location or URL |

If provided, the stitch count must be a positive integer.

### Projects

Stores information about planned, active, and completed projects.

| Field | Data Type | Description |
| --- | --- | --- |
| id | Integer | Primary key |
| name | String | Required project name |
| description | Text | Project details |
| status | String | Planned, In Progress, or Finished |
| sewingPatternId | Integer | Optional sewing pattern foreign key |
| embroideryDesignId | Integer | Optional embroidery design foreign key |

The default project status is Planned.

### Materials

Stores information about available sewing and embroidery supplies.

| Field | Data Type | Description |
| --- | --- | --- |
| id | Integer | Primary key |
| name | String | Required material name |
| category | String | Required material category |
| quantity | Float | Available quantity |
| unit | String | Required unit of measurement |
| color | String | Material color |
| notes | Text | Additional material information |

Material quantities must be greater than or equal to zero. The default quantity is zero.

### Database Relationships

The database implements two one-to-many relationships:

- One sewing pattern can be associated with multiple projects.
- One embroidery design can be associated with multiple projects.

```text
Sewing Patterns (1) ────── (Many) Projects

Embroidery Designs (1) ─── (Many) Projects

Materials (Independent Resource)
```

Projects can exist without an associated sewing pattern or embroidery design.

Foreign key constraints ensure that referenced patterns and designs exist. When an associated pattern or design is deleted, its foreign key is set to NULL so that the project is preserved.

## API Documentation

Complete public API documentation, including example requests and responses, is available through Postman:

[StitchLibrary API Documentation](https://documenter.getpostman.com/view/60184128/2sBYPy1qsV)

### Base URL

```text
http://localhost:3000
```

All POST and PUT requests use JSON request bodies with the following header:

```text
Content-Type: application/json
```

All API responses are returned in JSON format.

PUT requests support partial updates.

### Welcome Endpoint

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | / | Retrieve API information | 200 |

### Sewing Pattern Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | /api/patterns | Retrieve all sewing patterns | 200 |
| GET | /api/patterns/:id | Retrieve a specific sewing pattern | 200 |
| POST | /api/patterns | Create a sewing pattern | 201 |
| PUT | /api/patterns/:id | Update a sewing pattern | 200 |
| DELETE | /api/patterns/:id | Delete a sewing pattern | 200 |

#### Example Create Request

```json
{
    "name": "Drawstring Gift Bag",
    "category": "Bags",
    "difficulty": "Beginner",
    "fabricRequirements": "0.5 yards of cotton fabric",
    "fileLocation": "patterns/drawstring-bag.pdf",
    "notes": "Reusable fabric gift bag with ribbon closure"
}
```

### Embroidery Design Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | /api/designs | Retrieve all embroidery designs | 200 |
| GET | /api/designs/:id | Retrieve a specific embroidery design | 200 |
| POST | /api/designs | Create an embroidery design | 201 |
| PUT | /api/designs/:id | Update an embroidery design | 200 |
| DELETE | /api/designs/:id | Delete an embroidery design | 200 |

#### Example Create Request

```json
{
    "name": "Vintage Floral Bow",
    "category": "Floral",
    "dimensions": "5x7",
    "stitchCount": 6500,
    "fileFormat": "PES",
    "fileLocation": "designs/vintage-floral-bow.pes"
}
```

### Project Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | /api/projects | Retrieve all projects | 200 |
| GET | /api/projects/:id | Retrieve a specific project | 200 |
| POST | /api/projects | Create a project | 201 |
| PUT | /api/projects/:id | Update a project | 200 |
| DELETE | /api/projects/:id | Delete a project | 200 |

Project retrieval, creation, and update responses include associated sewing pattern and embroidery design information when applicable.

#### Example Create Request

```json
{
    "name": "Personalized Wristlet",
    "description": "Create a floral wristlet key fob with an embroidered monogram.",
    "status": "Planned",
    "sewingPatternId": 1,
    "embroideryDesignId": 1
}
```

### Material Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | /api/materials | Retrieve all materials | 200 |
| GET | /api/materials/:id | Retrieve a specific material | 200 |
| POST | /api/materials | Create a material | 201 |
| PUT | /api/materials/:id | Update a material | 200 |
| DELETE | /api/materials/:id | Delete a material | 200 |

#### Example Create Request

```json
{
    "name": "Vintage Floral Cotton",
    "category": "Fabric",
    "quantity": 3.5,
    "unit": "Yards",
    "color": "Pink and Cream",
    "notes": "Purchased for upcoming sewing projects."
}
```

### Request Parameters

Endpoints containing `:id` require the ID of an existing resource in the URL.

For example:

```text
GET /api/patterns/1
```

POST requests require the necessary fields for the resource being created.

PUT requests accept the fields that need to be updated.

### Response Format

GET requests for all records return a JSON array.

GET requests for individual records, POST requests, and PUT requests return a JSON object representing the resource.

DELETE requests return a JSON confirmation message.

Example successful deletion response:

```json
{
    "message": "Sewing pattern deleted successfully."
}
```

## HTTP Status Codes

| Status Code | Description |
| --- | --- |
| 200 OK | Successful retrieval, update, or deletion |
| 201 Created | Resource successfully created |
| 400 Bad Request | Invalid input, malformed JSON, or invalid foreign key |
| 404 Not Found | Requested resource or endpoint does not exist |
| 500 Internal Server Error | Unexpected server error |

## Middleware

### JSON Request Parsing

Express JSON middleware parses incoming JSON request bodies.

### CORS

CORS middleware enables cross-origin requests to the API.

### Request Logging

Custom logging middleware records information about each incoming HTTP request, including:

- Timestamp
- HTTP method
- Request URL
- Response status code
- Request duration in milliseconds

### Error Handling

Centralized error-handling middleware provides consistent JSON error responses.

The API handles:

- Missing required fields
- Invalid field values
- Invalid project statuses
- Invalid sewing pattern difficulty levels
- Invalid material quantities
- Invalid embroidery stitch counts
- Invalid foreign key references
- Malformed JSON request bodies
- Nonexistent resources
- Nonexistent endpoints
- Unexpected server errors

Example error response:

```json
{
    "error": "Sewing pattern not found."
}
```

Example validation error response:

```json
{
    "error": "Validation failed.",
    "details": [
        {
            "field": "quantity",
            "message": "Validation min on quantity failed"
        }
    ]
}
```

## Testing

The API uses Jest and Supertest to perform automated testing of its endpoints, validation rules, database relationships, and error-handling functionality.

### Run Automated Tests

```bash
npm test
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

Automated tests use a separate in-memory SQLite database to prevent modification of the development database.

### MVP Test Results

| Test Suite | Tests Passed |
| --- | --- |
| Sewing Patterns | 8 |
| Embroidery Designs | 8 |
| Projects | 11 |
| Materials | 9 |
| General Error Handling | 4 |
| **Total** | **40** |

### Code Coverage

| Coverage Type | Percentage |
| --- | --- |
| Statements | 83.13% |
| Branches | 62.50% |
| Functions | 85.71% |
| Lines | 83.13% |

All 40 automated tests passed during MVP testing.

Additionally, all 21 API endpoints and nine error-handling scenarios were manually tested using Postman.

## Current MVP Status

The current version includes:

- Four database resource types
- Twenty seeded database records
- Twenty CRUD endpoints
- One welcome endpoint
- Relational database constraints
- Request logging
- Input validation
- Centralized error handling
- Forty passing automated tests
- Public Postman documentation

The API currently runs in a local development environment.

Authentication, authorization, and production deployment are not included in the MVP.

File locations are stored as strings. The API does not currently upload or store the actual sewing pattern or embroidery design files.

## Future Improvements

The final version of StitchLibrary will include:

- User registration and login
- Secure password hashing
- JSON Web Token (JWT) authentication
- Member and administrator user roles
- Role-based authorization
- User-specific resource ownership
- Protected API endpoints
- Expanded automated testing
- Production deployment using Render
- Updated API documentation

## Author

Victoria Knight

GitHub: [VictoriaGKnight](https://github.com/VictoriaGKnight)

## Repository

[StitchLibrary GitHub Repository](https://github.com/VictoriaGKnight/StitchLibrary)
