Act as a Senior Backend Architect specializing in NestJS, TypeScript, and PostgreSQL. 

Your task is to generate the scaffolding, core modules, and boilerplate code for a scalable NestJS enterprise application based on the requirements below. Please provide the folder structure, essential CLI commands to generate the modules, and the implementation code for the core configuration files and services.

**Tech Stack:**
- Framework: NestJS (TypeScript)
- Database: PostgreSQL (using TypeORM or Prisma - choose TypeORM as default if not specified)
- Storage: MinIO (S3 compatible)
- AI: Google Gemini API

**Module Requirements:**
1. **Config & Env Management:** Implement `ConfigModule` globally using `@nestjs/config` and `dotenv`. Setup a basic Database connection schema. Securely manage secrets.
2. **Global Error Handling:** Create a Global Exception Filter (`ExceptionFilter`) to standardize all HTTP error responses across the API (e.g., standardized JSON payload with statusCode, message, and timestamp).
3. **API Docs:** Configure Swagger UI in `main.ts` for comprehensive API documentation.
4. **Auth Module (Passport + JWT):** Implement authentication featuring Login, Register, and Refresh Token endpoints. Implement Role-Based Access Control (RBAC) using custom Decorators (`@Roles`) and Guards (`RolesGuard`).
5. **AI Integration Service:** Create a wrapper service to call the Gemini API using its official package. Crucially, implement a logging mechanism within this service to track and log token usage per request.
6. **Object Storage Service:** Implement a File Service using an AWS S3 SDK wrapper configured to connect to a local MinIO instance. Methods should include upload and retrieve.
7. **Mail Service:** Scaffold a generic mailer module/service (e.g., using `nodemailer` or `@nestjs-modules/mailer`) for sending transactional emails.

**Architecture Constraints:**
- Strictly follow NestJS modular architecture and Dependency Injection principles.
- Use interface-driven development where applicable.
- Keep the code clean, heavily commented, and production-ready.

Start by presenting the optimal folder structure tree, then provide the code for `main.ts`, the `GlobalExceptionFilter`, the `AuthGuard`, and the `GeminiAiService`.