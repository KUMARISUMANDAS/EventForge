# System Architecture & Database ER Diagram

## Architecture Overview

EventForge follows a clean, multi-layered architecture separating the **React + TypeScript SPA** from the **ASP.NET Core 10 Web API**:

- **Presentation (`frontend/`)**: React 19, TypeScript, Vite, Tailwind CSS, React Router v7, React Hook Form, Recharts, QRCode.react, Axios.
- **API Layer (`EventPlatform.API`)**: REST controllers, JWT Bearer authentication, global exception middleware, Swagger/OpenAPI, static media uploads (`wwwroot/uploads`).
- **Application Layer (`EventPlatform.Application`)**: Business services, DTOs, validation logic, transactional orchestration, CSV generation.
- **Domain Layer (`EventPlatform.Domain`)**: Entities, enums, domain exceptions.
- **Infrastructure Layer (`EventPlatform.Infrastructure`)**: EF Core 10 SQL Server `AppDbContext`, ASP.NET Core Identity, migrations, local file storage, SMTP email delivery, database seeder.

## Entity Relationship Diagram

```mermaid
erDiagram
    Organizations ||--o{ ApplicationUsers : "employs"
    Organizations ||--o{ Events : "owns"
    Events ||--|| EventLandingPages : "has"
    Events ||--o{ RegistrationFormFields : "defines"
    Events ||--o{ TicketCategories : "offers"
    Events ||--o{ Registrations : "receives"
    Registrations ||--o{ RegistrationTickets : "includes"
    TicketCategories ||--o{ RegistrationTickets : "allocated_in"
    Registrations ||--o{ RegistrationFieldValues : "captures"
    RegistrationFormFields ||--o{ RegistrationFieldValues : "answers"
```
