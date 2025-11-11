<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

## NestJS Project Instructions

This is a NestJS application with TypeScript. When working with this codebase:

- Use TypeScript best practices and proper typing
- Follow NestJS conventions for controllers, services, modules, and decorators
- Use dependency injection patterns
- Follow the established project structure with src/ directory
- Use proper error handling and validation
- Write clean, maintainable code following SOLID principles
- Use appropriate HTTP status codes and responses
- Implement proper logging where needed
- Follow NestJS testing patterns with Jest

### Project Structure
- `src/` - Main application source code
- `src/app.module.ts` - Root application module
- `src/main.ts` - Application entry point
- `src/app.controller.ts` - Main application controller
- `src/app.service.ts` - Main application service
- `test/` - Test files
- `dist/` - Compiled output (generated)

### Key Commands
- `npm run start` - Start the application
- `npm run start:dev` - Start in development mode with hot reload
- `npm run build` - Build the application
- `npm run test` - Run tests
- `npm run test:watch` - Run tests in watch mode