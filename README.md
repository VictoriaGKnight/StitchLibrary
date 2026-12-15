# StitchLibrary API

## Project Overview

StitchLibrary is a RESTful API designed to help sewing and embroidery enthusiasts organize their sewing patterns, embroidery designs, projects, and material inventory in one centralized system.

The API allows users to create, retrieve, update, and delete records across four primary resources. Projects can be associated with existing sewing patterns and embroidery designs, allowing users to organize and track their creative projects.

This is the final project release (version 2.0.0), with authenticated user accounts, role-based access, project-material assignments, search and filtering, and a deployed PostgreSQL database.

- [Live API](https://stitchlibrary.onrender.com/)
- [Public Postman documentation](https://documenter.getpostman.com/view/60184128/2sBYPy1qsV)
- [GitHub repository](https://github.com/VictoriaGKnight/StitchLibrary)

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
- User registration, login, profile retrieval, and logout
- bcrypt password hashing and JWT authentication
- Member and administrator roles with resource ownership enforcement
- Search and filtering across all four primary resources
- Many-to-many project-material relationships with quantity tracking
- Production deployment using Render and PostgreSQL

## Technologies Used

| Technology | Purpose |
| --- | --- |
| Node.js | JavaScript runtime environment |
| Express.js | RESTful API framework |
| SQLite | Local development and in-memory testing |
| PostgreSQL | Production relational database |
| bcrypt | Password hashing |
| jsonwebtoken | JWT creation and verification |
| Render | Production hosting |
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
npm ci
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and configure the following values:

```env
NODE_ENV=development
PORT=3000
DB_NAME=stitchlibrary-v3.db
JWT_SECRET=replace_with_a_generated_secret
JWT_EXPIRES_IN=24h
```

Generate a private secret using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

| Variable | Purpose |
| --- | --- |
| NODE_ENV | development, test, or production |
| PORT | Local HTTP port; supplied by Render in production |
| DB_NAME | Local SQLite database filename |
| DATABASE_URL | PostgreSQL connection URL; required in production |
| JWT_SECRET | Private signing secret; production requires at least 32 bytes |
| JWT_EXPIRES_IN | Token lifetime (defaults to 24h) |
| ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD | Optional production administrator initialization settings; supply all three together |

Never commit `.env`, database credentials, actual passwords, or JWTs. Use different signing secrets for development and production.

### 4. Initialize the Database

```bash
npm run db:setup
```

This command creates the database and its required tables.

### 5. Seed the Database

```bash
npm run db:seed
```

This optional development-only command populates the database with three users and 20 sample resource records:

- 4 sewing patterns
- 4 embroidery designs
- 5 projects
- 7 materials

Local sample accounts (development only):

| Email | Role |
| --- | --- |
| admin@example.com | admin |
| member@example.com | member |
| member2@example.com | member |

The local seed password is `TestPassword123!` for all three accounts. These are not production credentials.

**Warning:** Seeding resets the development database. Rotate the local JWT secret after reseeding to invalidate tokens associated with previous user IDs. Never seed production.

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
│   ├── models/          # Seven Sequelize models
│   ├── setup.js
│   ├── seed.js
│   └── createAdmin.js
├── middleware/
│   ├── auth.js
│   ├── authorize.js
│   ├── validateId.js
│   ├── logger.js
│   └── errorHandler.js
├── routes/
│   ├── auth.js
│   ├── patterns.js
│   ├── designs.js
│   ├── projects.js
│   └── materials.js
├── utils/
│   └── queryFilters.js
├── tests/               # Automated suites and test helpers
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── server.js
```

## Database Design

The database contains seven models: four primary resources, User, ProjectMaterial, and RevokedToken. The four primary resources and User have auto-incrementing integer primary keys. Models include creation and update timestamps.

### Sewing Patterns

Stores information about sewing patterns.

| Field | Data Type | Description |
| --- | --- | --- |
| id | Integer | Primary key |
| userId | Integer | Required owner foreign key |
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
| userId | Integer | Required owner foreign key |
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
| userId | Integer | Required owner foreign key |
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
| userId | Integer | Required owner foreign key |
| name | String | Required material name |
| category | String | Required material category |
| quantity | Float | Available quantity |
| unit | String | Required unit of measurement |
| color | String | Material color |
| notes | Text | Additional material information |

Material quantities must be greater than or equal to zero. The default quantity is zero.

### Users

| Field | Data Type | Description |
| --- | --- | --- |
| id | Integer | Primary key |
| name | String | Required user name |
| email | String | Required unique email, normalized on registration |
| password | String | bcrypt password hash; excluded from normal queries and API responses |
| role | String | member or admin; defaults to member |

### Project Materials

| Field | Data Type | Description |
| --- | --- | --- |
| projectId | Integer | Foreign key and part of composite primary key |
| materialId | Integer | Foreign key and part of composite primary key |
| quantityUsed | Float | Required quantity, minimum 0.000001 |

The composite primary key prevents duplicate assignments of a material to the same project.

### Revoked Tokens

| Field | Data Type | Description |
| --- | --- | --- |
| jti | String | Unique JWT identifier and primary key |
| expiresAt | Date | Token expiration time |

Revoked token identifiers are stored in the database so logged-out tokens cannot be reused.

### Database Relationships

```text
User (1) ─────────────── (Many) Sewing Patterns
User (1) ─────────────── (Many) Embroidery Designs
User (1) ─────────────── (Many) Projects
User (1) ─────────────── (Many) Materials
Sewing Pattern (1) ───── (Many) Projects
Embroidery Design (1) ── (Many) Projects
Project (1) ── (Many) ProjectMaterial (Many) ── (1) Material
```

- Every primary resource belongs to one user. Deleting a user cascades to owned resources at the database level.
- Projects can exist without an associated pattern or design. Deleting either sets its project foreign key to NULL, preserving the project.
- Projects and materials have a many-to-many relationship through ProjectMaterial. Deleting either removes its junction records without deleting the other resource.
- Related patterns, designs, and materials must belong to the project's owner, even when an administrator modifies the project.
- Material assignment tracks quantity used separately and does not automatically deduct inventory.

## API Documentation

Complete public API documentation, including example requests and responses, is available through Postman:

[StitchLibrary API Documentation](https://documenter.getpostman.com/view/60184128/2sBYPy1qsV)

### Base URLs

| Environment | Base URL |
| --- | --- |
| Local | `http://localhost:3000` |
| Production | `https://stitchlibrary.onrender.com` |

In Postman, set `baseUrl` without a trailing slash. Use `{{token}}` as the collection Bearer token and keep actual credentials in private environment values.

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

### Authentication and Authorization

Only the welcome, registration, and login endpoints are public. All other endpoints require a valid Bearer JWT:

```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
```

| Method | Endpoint | Access | Success Status |
| --- | --- | --- | --- |
| POST | /api/register | Public | 201 |
| POST | /api/login | Public | 200 |
| GET | /api/profile | Authenticated | 200 |
| POST | /api/logout | Authenticated | 200 |
| GET | /api/users | Administrator | 200 |

Example registration body:

```json
{
    "name": "Example Member",
    "email": "example@example.com",
    "password": "<YOUR_PRIVATE_PASSWORD>"
}
```

Passwords must be at least eight characters and no more than 72 UTF-8 bytes. Public registration always creates a member account.

Example login body:

```json
{
    "email": "example@example.com",
    "password": "<YOUR_PRIVATE_PASSWORD>"
}
```

A successful login returns a token and user information. In Postman, the login post-response script can store the token automatically:

```javascript
if (pm.response.code === 200) {
    const response = pm.response.json();
    if (response.token) {
        pm.environment.set("token", response.token);
    }
}
```

Logout revokes the current token. Log in again to obtain a new token. Password hashes are never returned by the API.

| Permission | Member | Administrator |
| --- | --- | --- |
| Create resources | Own account | Own account |
| Read, update, delete resources | Own resources only | All users' resources |
| Manage project-material assignments | Own projects | All projects, subject to owner matching |
| Retrieve user list | No | Yes |
| Transfer resource ownership | No | No |

An authenticated member requesting an existing resource owned by another user receives 403. Missing resources return 404. The server assigns ownership on creation; clients cannot set or transfer ownership.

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

Project retrieval, creation, and update responses include `SewingPattern`, `EmbroideryDesign`, and `Materials`. Optional pattern and design relationships can be null; material assignments include `ProjectMaterial.quantityUsed`. Use actual IDs belonging to the project owner in the example below.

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

### Project-Material Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| GET | /api/projects/:id/materials | Retrieve assigned materials | 200 |
| POST | /api/projects/:id/materials | Assign a material | 201 |
| PUT | /api/projects/:id/materials/:materialId | Update quantity used | 200 |
| DELETE | /api/projects/:id/materials/:materialId | Remove assignment | 200 |

Example assignment body:

```json
{
    "materialId": 1,
    "quantityUsed": 1.5
}
```

Example quantity update body:

```json
{
    "quantityUsed": 2
}
```

Use existing project and material IDs. Quantity used must be a finite number of at least 0.000001. Duplicate assignments return 409 Conflict. Removing an assignment does not delete the material or change inventory.

### Search and Filtering

All four collection GET endpoints support case-insensitive partial name searching and the following filters:

| Endpoint | Supported query parameters |
| --- | --- |
| /api/patterns | search, category, difficulty |
| /api/designs | search, category, fileFormat |
| /api/projects | search, status |
| /api/materials | search, category, stock |

Examples:

```text
GET /api/patterns?search=tote&difficulty=Intermediate
GET /api/designs?search=floral&fileFormat=PES
GET /api/projects?status=In%20Progress
GET /api/materials?category=Fabric&stock=in-stock
```

Filters can be combined. Category, difficulty, fileFormat, and status use exact matching. Stock accepts `in-stock` (quantity greater than zero) or `out-of-stock` (quantity equal to zero); invalid stock values return 400. No matches return an empty array with status 200. Ownership restrictions still apply to filtered results.

### Request Parameters

Endpoints containing `:id` or `:materialId` require positive integer IDs in the URL. Invalid ID formats return 400.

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
| 401 Unauthorized | Missing, invalid, expired, or revoked token; invalid login credentials |
| 403 Forbidden | Insufficient role or resource ownership permissions |
| 409 Conflict | Duplicate email or material assignment |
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

### Authentication, Authorization, and ID Validation

Authentication middleware verifies the JWT signature, expiration, revocation status, and current user account. Authorization middleware checks roles and ownership. ID validation rejects malformed or out-of-range resource identifiers before database queries.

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
- Missing, invalid, expired, or revoked authentication tokens
- Unauthorized resource access and insufficient permissions
- Duplicate records and assignments
- Invalid stock filters and resource IDs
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

### Final Test Results

| Metric | MVP | Final release |
| --- | ---: | ---: |
| Test suites | 5 | 11 |
| Passing tests | 40 | 332 |
| Statements | 83.13% | 89.05% |
| Branches | 62.50% | 82.93% |
| Functions | 85.71% | 90.47% |
| Lines | 83.13% | 89.05% |

The final local test run passed all 332 tests across 11 suites. Coverage includes CRUD, authentication, logout, authorization, ownership, validation, search and filtering, database relationships, error handling, and administrator initialization.

Production Postman verification covered authentication, primary CRUD endpoints, search and filtering, project-material assignments, member isolation, logout, and persistence after redeployment. Extended manual administrator permission checks were not repeated in full; those scenarios are covered by automated tests. Automated tests use SQLite rather than PostgreSQL.

## Production Deployment

The API is deployed as a Render Node.js web service backed by PostgreSQL.

- Build command: `npm ci`
- Start command: `npm start`
- Health check: `/`
- Production configuration: `NODE_ENV=production`, private `DATABASE_URL`, private `JWT_SECRET`, and optional `JWT_EXPIRES_IN`.
- Database initialization synchronizes tables without resetting existing records.
- Optional administrator initialization creates an administrator using private environment variables. Remove all three ADMIN variables after successful initialization; the account remains in PostgreSQL.

Visit the [live API](https://stitchlibrary.onrender.com/) and register your own member account to begin using protected endpoints. Existing sample records belong to their respective owners and are not publicly accessible.

## Peer Review Improvements

| Feedback | Implemented improvement |
| --- | --- |
| Reduce repeated project fields and includes | Extracted reusable project field and association constants |
| Connect projects and materials | Added many-to-many relationships and quantity tracking through ProjectMaterial |
| Use appropriate duplicate-record status codes | Changed unique constraint responses to 409 Conflict |
| Verify nullable foreign keys and deletion behavior | Confirmed SET NULL relationships and added deletion tests |
| Introduce users and resource relationships | Added User model, authentication, role-based authorization, and ownership |

## Final Project Status

Version 2.0.0 includes seven database models, 30 API endpoints (20 primary CRUD, four project-material, five authentication/administration, and one welcome), 332 passing automated tests, public Postman documentation, and a production deployment.

## Limitations and Future Improvements

- File locations are stored as strings; actual file upload and storage are not implemented.
- Material assignments track usage without automatically deducting inventory.
- Search and filtering do not currently include pagination.
- Expired revoked-token records are not automatically cleaned up.
- Future improvements could include password reset, email verification, file uploads, inventory adjustment workflows, and a frontend interface.
- The deployment uses free-tier hosting; cold starts and database expiration may affect long-term availability. A persistent paid database or migration would be needed for reliable long-term hosting.

## Author

Victoria Knight

GitHub: [VictoriaGKnight](https://github.com/VictoriaGKnight)

## Repository

[StitchLibrary GitHub Repository](https://github.com/VictoriaGKnight/StitchLibrary)