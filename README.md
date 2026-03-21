# DMI Security

Sistema de gestión de seguridad desarrollado con Next.js 16, TypeORM y PostgreSQL.

## Características

- 🔐 Autenticación con NextAuth.js
- 🏗️ Arquitectura de monolito con App Router
- 🗄️ Base de datos PostgreSQL con TypeORM
- 🎨 Interfaz con Tailwind CSS
- 🐳 Contenerización con Docker

## Requisitos

- Docker y Docker Compose
- Node.js 20+ (para desarrollo local)

## Instalación con Docker

```bash
# Levantar los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f
```

## Desarrollo Local

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Iniciar servidor de desarrollo
npm run dev
```

## Estructura del Proyecto

```
src/
├── app/
│   ├── api/              # API routes
│   │   ├── auth/         # Autenticación (NextAuth)
│   │   └── users/        # CRUD de usuarios
│   ├── dashboard/        # Panel protegido
│   └── login/            # Página de login
├── controller/           # Controladores (patrón NestJS)
├── entity/               # Entidades de TypeORM
├── lib/                  # Configuraciones
├── repository/           # Repositorios (patrón NestJS)
└── service/             # Servicios (patrón NestJS)
```

## API Endpoints

### Autenticación
- `POST /api/auth/[...nextauth]` - NextAuth.js endpoints
- `POST /api/auth/login` - Inicio de sesión manual

### Usuarios
- `GET /api/users` - Listar todos los usuarios
- `POST /api/users` - Crear usuario
- `DELETE /api/users?id={id}` - Eliminar usuario

## Variables de Entorno

```env
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=dmi_user
DATABASE_PASSWORD=dmi_password
DATABASE_NAME=dmi_security
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3000
```

## Roles de Usuario

- `admin`: Acceso total al sistema
- `employee`: Acceso limitado


