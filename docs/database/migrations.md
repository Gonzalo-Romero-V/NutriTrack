# Migraciones de Base de Datos - NutriTrack

## Estrategia de Migraciones

Se utiliza **Prisma Migrate** para gestionar las migraciones de esquema de base de datos. Prisma genera migraciones automáticamente basándose en cambios en el schema.

## Configuración de Prisma

### Archivo `schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id                  String   @id @default(uuid())
  googleId            String   @unique @map("google_id")
  email               String   @unique
  role                UserRole @default(PATIENT)
  googleAccessToken   String?  @map("google_access_token") @db.Text
  googleRefreshToken  String?  @map("google_refresh_token") @db.Text
  tokenExpiresAt      DateTime? @map("token_expires_at")
  createdAt           DateTime @default(now()) @map("created_at")
  updatedAt           DateTime @updatedAt @map("updated_at")

  patient      Patient?
  nutritionist Nutritionist?

  @@map("users")
}

enum UserRole {
  PATIENT
  NUTRITIONIST
}

model Patient {
  id          String   @id @default(uuid())
  userId      String   @unique @map("user_id")
  name        String?
  dateOfBirth DateTime? @map("date_of_birth") @db.Date
  gender      Gender?
  heightCm    Decimal?  @map("height_cm") @db.Decimal(5, 2)

  user              User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  healthMetrics     HealthMetric[]
  recommendations   Recommendation[]
  patientNutritionists PatientNutritionist[]

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("patients")
}

enum Gender {
  MALE
  FEMALE
  OTHER
}

model Nutritionist {
  id            String   @id @default(uuid())
  userId        String   @unique @map("user_id")
  name          String?
  licenseNumber String?   @map("license_number")

  user                 User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  patientNutritionists PatientNutritionist[]

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("nutritionists")
}

model PatientNutritionist {
  id            String   @id @default(uuid())
  patientId     String   @map("patient_id")
  nutritionistId String  @map("nutritionist_id")
  assignedAt    DateTime @default(now()) @map("assigned_at")
  isActive      Boolean  @default(true) @map("is_active")
  createdAt     DateTime @default(now()) @map("created_at")

  patient      Patient      @relation(fields: [patientId], references: [id], onDelete: Cascade)
  nutritionist Nutritionist @relation(fields: [nutritionistId], references: [id], onDelete: Cascade)

  @@unique([patientId, nutritionistId])
  @@map("patient_nutritionist")
}

model HealthMetric {
  id         String      @id @default(uuid())
  patientId  String      @map("patient_id")
  metricType MetricType  @map("metric_type")
  value      Decimal     @db.Decimal(10, 2)
  unit       String
  metricDate DateTime    @map("metric_date") @db.Date
  source     String      @default("google_fit")
  rawData    Json?       @map("raw_data")

  patient Patient @relation(fields: [patientId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@unique([patientId, metricType, metricDate])
  @@map("health_metrics")
}

enum MetricType {
  STEPS
  CALORIES
  WEIGHT
  HEART_RATE
}

model Recommendation {
  id               String             @id @default(uuid())
  patientId        String             @map("patient_id")
  recommendationType RecommendationType @map("recommendation_type")
  title            String
  content          String             @db.Text
  priority         Priority           @default(MEDIUM)
  contextData      Json?              @map("context_data")
  generatedAt      DateTime           @map("generated_at")

  patient Patient @relation(fields: [patientId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now()) @map("created_at")

  @@map("recommendations")
}

enum RecommendationType {
  NUTRITION
  EXERCISE
  GENERAL
}

enum Priority {
  LOW
  MEDIUM
  HIGH
}
```

## Orden de Creación de Tablas

Las migraciones deben crearse en este orden para respetar las dependencias de foreign keys:

1. **users** - Tabla base sin dependencias
2. **patients** - Depende de users
3. **nutritionists** - Depende de users
4. **patient_nutritionist** - Depende de patients y nutritionists
5. **health_metrics** - Depende de patients
6. **recommendations** - Depende de patients

## Comandos de Migración

### Desarrollo

```bash
# Crear nueva migración después de cambiar schema.prisma
npx prisma migrate dev --name nombre_descriptivo

# Aplicar migraciones pendientes
npx prisma migrate dev

# Resetear base de datos (solo desarrollo)
npx prisma migrate reset
```

### Producción

```bash
# Aplicar migraciones sin interactividad
npx prisma migrate deploy

# Ver estado de migraciones
npx prisma migrate status
```

## Migración Inicial

### Nombre: `init`

Esta migración crea todas las tablas base del sistema.

**Contenido:**
- Crear extensión UUID (si no existe)
- Crear ENUMs
- Crear tabla `users`
- Crear tabla `patients`
- Crear tabla `nutritionists`
- Crear tabla `patient_nutritionist`
- Crear tabla `health_metrics`
- Crear tabla `recommendations`
- Crear índices
- Crear constraints de foreign keys

## Seeds (Datos Iniciales)

### Archivo `prisma/seed.ts`

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Crear usuario de prueba (opcional)
  // Solo para desarrollo
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### Ejecutar Seeds

```bash
npx prisma db seed
```

**Nota**: Los seeds son opcionales y solo para desarrollo/testing.

## Migraciones Futuras (Ejemplos)

### Agregar Campo

```prisma
// En schema.prisma
model User {
  // ... campos existentes
  lastLoginAt DateTime? @map("last_login_at")
}
```

```bash
npx prisma migrate dev --name add_last_login_to_users
```

### Agregar Índice

```prisma
model HealthMetric {
  // ... campos existentes
  
  @@index([patientId, metricDate])
}
```

```bash
npx prisma migrate dev --name add_health_metrics_index
```

### Modificar Tipo de Campo

```prisma
model Patient {
  // Cambiar height_cm de Decimal a Integer
  heightCm Int? @map("height_cm")
}
```

**Precaución**: Migraciones que modifican tipos pueden requerir transformación de datos.

## Rollback de Migraciones

Prisma no soporta rollback automático. Para revertir:

1. Modificar `schema.prisma` al estado anterior
2. Crear nueva migración: `npx prisma migrate dev --name revert_changes`
3. O restaurar desde backup de BD

## Consideraciones MVP

**Implementar:**
- Migración inicial con todas las tablas
- Seeds básicos (opcional)
- Comandos de migración documentados

**No implementar:**
- Migraciones complejas con transformación de datos
- Particionamiento de tablas
- Archivo de datos antiguos
- Migraciones de datos (solo esquema en MVP)

## Buenas Prácticas

1. **Nombres descriptivos**: Usar nombres claros en migraciones
2. **Una migración por cambio**: No acumular múltiples cambios
3. **Revisar SQL generado**: Verificar que Prisma genera el SQL correcto
4. **Backup antes de migrar**: En producción, siempre hacer backup
5. **Probar en staging**: Probar migraciones en ambiente similar a producción
6. **Documentar cambios**: Comentar cambios importantes en código

