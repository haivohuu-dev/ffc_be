# Scaffolding and Architecture for Enterprise NestJS Application

This plan addresses scaffolding for a scalable NestJS enterprise application using PostgreSQL, MinIO, and Google Gemini API.

## 1. Optimal Folder Structure

Following modular architecture and Domain-Driven Design (DDD) principles:

```text
src/
├── common/                # Globally shared resources
│   ├── config/            # Env config (e.g. env.validation.ts)
│   ├── decorators/        # Custom decorators (e.g., @Roles(), @CurrentUser())
│   ├── filters/           # Global exception filters (e.g., global-exception.filter.ts)
│   ├── guards/            # Global/Shared guards (e.g., jwt-auth.guard.ts, roles.guard.ts)
│   ├── interceptors/      # Global interceptors (logging, generic responses)
│   ├── interfaces/        # Shared interfaces
│   └── utils/             # Helper functions
├── modules/               # Feature domain modules
│   ├── database/          # TypeORM/Postgres initialization
│   ├── auth/              # Passport + JWT implementation (Login, Register, Refresh)
│   ├── users/             # User entity and management logic
│   ├── ai/                # Gemini API integration and token usage tracking
│   ├── storage/           # AWS S3 wrapper connecting to local MinIO instance
│   └── mail/              # Generic transactional email service
├── app.module.ts          # Root module incorporating common structures
└── main.ts                # Application entry point (Swagger config, globals)
```

## 2. Essential CLI Commands

Run these to quickly build the skeleton structure:

```bash
# Core Dependencies
npm install @nestjs/config @nestjs/typeorm typeorm pg @nestjs/passport passport passport-jwt @nestjs/jwt @nestjs/swagger swagger-ui-express class-validator class-transformer @google/generative-ai @aws-sdk/client-s3 nodemailer @nestjs-modules/mailer

# Dev Dependencies
npm install -D @types/passport-jwt @types/nodemailer

# Modules
nest g module common/config
nest g module modules/database
nest g module modules/auth
nest g module modules/users
nest g module modules/ai
nest g module modules/storage
nest g module modules/mail

# Controllers & Services
nest g controller modules/auth
nest g service modules/auth
nest g service modules/users
nest g controller modules/ai
nest g service modules/ai gemini-ai
nest g service modules/storage
nest g service modules/mail

# Cross-cutting concerns
nest g filter common/filters/global-exception --flat
nest g guard common/guards/jwt-auth --flat
nest g guard common/guards/roles --flat
nest g decorator common/decorators/roles --flat
```

## 3. Implementation Code

### A. `src/main.ts` (API Docs setup & Globals)
Setup validation, the global error filter, and the Swagger UI.

```typescript
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // Enable CORS
  app.enableCors();

  // Global Prefix
  app.setGlobalPrefix('api/v1');

  // Global Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Global Exception Filter
  app.useGlobalFilters(new GlobalExceptionFilter(new Logger('Exceptions')));

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('Enterprise API')
    .setDescription('The core API documentation for the enterprise application.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
    
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`Application is running on: http://localhost:${port}/api/v1`);
  logger.log(`Swagger docs available at: http://localhost:${port}/api/docs`);
}
bootstrap();
```

### B. `src/common/filters/global-exception.filter.ts`
Standardized HTTP error responses.

```typescript
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: Logger) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttpException = exception instanceof HttpException;
    const status = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const message = isHttpException
      ? exception.getResponse()
      : 'Internal server error';

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message: typeof message === 'object' && message['message'] 
          ? message['message'] 
          : message,
    };

    // Log the error
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url}`,
        (exception as Error).stack,
        'GlobalExceptionFilter',
      );
    } else {
      this.logger.warn(
        `${request.method} ${request.url} - Status: ${status}`,
        'GlobalExceptionFilter',
      );
    }

    response.status(status).json(errorResponse);
  }
}
```

### C. AuthGuard & RolesGuard
Implementing `JwtAuthGuard` and `RolesGuard`. For a true enterprise app, combining Passport strategy validation with custom Decorators.

**`src/common/guards/jwt-auth.guard.ts`**
```typescript
import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err, user, info) {
    if (err || !user) {
      throw err || new UnauthorizedException('Missing or invalid token');
    }
    return user;
  }
}
```

**`src/common/decorators/roles.decorator.ts`**
```typescript
import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
```

**`src/common/guards/roles.guard.ts`**
```typescript
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true; // No specific role required, proceed
    }

    const { user } = context.switchToHttp().getRequest();
    
    if (!user || !user.role) {
      throw new ForbiddenException('User context missing or roles not assigned');
    }

    const hasRole = requiredRoles.some((role) => user.role.includes(role));
    if (!hasRole) {
      throw new ForbiddenException('Insufficient permissions');
    }
    
    return true;
  }
}
```

### D. `src/modules/ai/gemini-ai.service.ts`
Wrapper service around `@google/generative-ai` with request logging for token tracking.

```typescript
import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, CountTokensResponse } from '@google/generative-ai';

@Injectable()
export class GeminiAiService {
  private readonly genAI: GoogleGenerativeAI;
  private readonly logger = new Logger(GeminiAiService.name);
  
  // Choose model based on requirements, e.g., 'gemini-1.5-pro' or 'gemini-1.5-flash'
  private readonly MODEL_NAME = 'gemini-1.5-pro'; 

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.error('GEMINI_API_KEY is not defined in the environment variables.');
    }
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  /**
   * Generates content from a text prompt and logs token usage.
   * @param prompt The input question or text
   * @returns The generated string
   */
  async generateTextContent(prompt: string): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({ model: this.MODEL_NAME });

      // Calculate input tokens for logging
      const inputTokenCount = await model.countTokens(prompt);

      // Generate content
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Log the token usages
      this.logTokenUsage(inputTokenCount, response.usageMetadata);

      return text;
    } catch (error) {
      this.logger.error(`Error generating AI content: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to process AI request.');
    }
  }

  /**
   * Internal mechanism to track and log token metrics
   */
  private logTokenUsage(
    inputCount: CountTokensResponse, 
    usageMetadata: any
  ) {
    // Determine the tokens consumed. If standard usage metadata is available from GenAI SDK:
    const promptTokens = usageMetadata?.promptTokenCount || inputCount.totalTokens;
    const candidatesTokens = usageMetadata?.candidatesTokenCount || 0;
    const totalTokens = usageMetadata?.totalTokenCount || promptTokens + candidatesTokens;

    this.logger.log(
      `AI Token Usage - Prompt Tokens: ${promptTokens} | Candidate Tokens: ${candidatesTokens} | Total: ${totalTokens}`,
    );
    
    // Future Note: Consider storing these metrics to a database table like 'AiTokenLogs'
    // for cost analysis and quota management linked to user IDs.
  }
}
```

## User Review Required

> [!IMPORTANT]
> The above plan shows the comprehensive scaffolding, dependency updates, and foundational file structures. Please review and let me know if you would like me to proceed with actually generating these files and modifying your local repository.
