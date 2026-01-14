# Autenticación - NutriTrack

## Visión General

La autenticación utiliza Google OAuth 2.0, que sirve tanto para autenticar usuarios como para obtener permisos de acceso a Google Fit API. Un solo flujo de login proporciona ambas capacidades.

## Flujo de Autenticación Completo

```mermaid
sequenceDiagram
    participant U as Usuario
    participant FE as Frontend
    participant BE as Backend
    participant GO as Google OAuth
    participant GF as Google Fit API
    participant DB as PostgreSQL

    U->>FE: Click "Login con Google"
    FE->>GO: Redirect a Google OAuth
    GO->>U: Solicita permisos (perfil + Google Fit)
    U->>GO: Autoriza permisos
    GO->>FE: Redirect con authorization_code
    FE->>BE: POST /auth/google {code}
    
    BE->>GO: Intercambia code por tokens
    GO-->>BE: access_token, refresh_token, id_token
    
    BE->>GO: Obtiene info de usuario (id_token)
    GO-->>BE: user_info (email, google_id)
    
    BE->>DB: Guarda/Crea usuario
    Note over DB: google_id, email, role,<br/>access_token, refresh_token
    
    BE->>GF: Verifica acceso a Google Fit
    GF-->>BE: Confirma permisos
    
    BE-->>FE: JWT token + user info
    FE->>FE: Almacena token (httpOnly cookie o localStorage)
```

## OAuth 2.0 con Google

### Scopes Requeridos

La aplicación solicita los siguientes scopes de Google:

```
https://www.googleapis.com/auth/userinfo.email
https://www.googleapis.com/auth/userinfo.profile
https://www.googleapis.com/auth/fitness.activity.read
https://www.googleapis.com/auth/fitness.body.read
https://www.googleapis.com/auth/fitness.heart_rate.read
```

**Explicación de scopes:**
- `userinfo.email` y `userinfo.profile`: Información básica del usuario
- `fitness.activity.read`: Lectura de actividad física (pasos, calorías)
- `fitness.body.read`: Lectura de métricas corporales (peso)
- `fitness.heart_rate.read`: Lectura de frecuencia cardíaca

### Configuración en Google Cloud Console

1. Crear proyecto en Google Cloud Console
2. Habilitar Google Fit API
3. Crear OAuth 2.0 credentials
4. Configurar redirect URIs:
   - Desarrollo: `http://localhost:3000/auth/callback`
   - Producción: `https://nutritrack.com/auth/callback`

## Gestión de Tokens

### Tokens de Google

#### Access Token
- **Propósito**: Acceso a Google Fit API
- **Duración**: ~1 hora
- **Almacenamiento**: Base de datos (encriptado)
- **Uso**: Backend lo usa para consultar Google Fit

#### Refresh Token
- **Propósito**: Renovar access token cuando expira
- **Duración**: Indefinida (hasta que se revoque)
- **Almacenamiento**: Base de datos (encriptado)
- **Uso**: Backend lo usa automáticamente cuando access_token expira

#### ID Token
- **Propósito**: Información del usuario (email, google_id)
- **Duración**: ~1 hora
- **Uso**: Solo durante login inicial

### Tokens de la Aplicación (JWT)

El backend genera un JWT propio para autenticar requests del frontend:

```json
{
  "userId": "user_id",
  "email": "user@example.com",
  "role": "patient",
  "iat": 1234567890,
  "exp": 1234571490
}
```

- **Duración**: 1 hora
- **Almacenamiento**: Frontend (httpOnly cookie recomendado)
- **Uso**: Autenticar requests a la API

## Estrategia de Almacenamiento

### En Base de Datos (PostgreSQL)

Tabla `users` almacena:

```sql
- google_id: VARCHAR (único)
- email: VARCHAR (único)
- role: ENUM ('patient', 'nutritionist')
- google_access_token: TEXT (encriptado)
- google_refresh_token: TEXT (encriptado)
- token_expires_at: TIMESTAMP
```

**Seguridad:**
- Tokens encriptados antes de guardar
- No almacenar tokens en texto plano
- Usar variables de entorno para keys de encriptación

### En Frontend

**Opción 1: httpOnly Cookies (Recomendado)**
- Más seguro (no accesible desde JavaScript)
- Protegido contra XSS
- Requiere configuración CORS

**Opción 2: localStorage**
- Más fácil de implementar
- Accesible desde JavaScript
- Vulnerable a XSS

**Recomendación**: Usar httpOnly cookies en producción.

## Refresh Automático de Tokens

### Google Access Token

El backend debe refrescar automáticamente cuando:
1. Access token está próximo a expirar (< 5 minutos)
2. Request a Google Fit API retorna 401

**Flujo:**
```javascript
if (token_expires_at < now + 5min) {
  refreshGoogleAccessToken(refresh_token)
}
```

### JWT de la Aplicación

El frontend debe refrescar cuando:
1. Token está próximo a expirar
2. Request retorna 401

**Flujo:**
```javascript
// Interceptor de Axios
if (token_expires_soon) {
  refreshAppToken()
}
```

## Implementación Técnica

### Backend (Passport.js)

```javascript
// Estrategia de Google OAuth
passport.use(new GoogleStrategy({
  clientID: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  callbackURL: "/auth/google/callback"
}, async (accessToken, refreshToken, profile, done) => {
  // Guardar tokens y crear/actualizar usuario
}));
```

### Frontend (NextAuth.js o implementación propia)

Si se usa NextAuth.js:
```javascript
GoogleProvider({
  clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  authorization: {
    params: {
      scope: "openid email profile https://www.googleapis.com/auth/fitness.activity.read ..."
    }
  }
})
```

## Seguridad

### Mejores Prácticas

1. **HTTPS obligatorio** en producción
2. **Validar tokens** en cada request
3. **Encriptar tokens** en base de datos
4. **Rate limiting** en endpoints de auth
5. **CSRF protection** en formularios
6. **Validar redirect URIs** para prevenir ataques
7. **Logout revoca tokens** cuando sea posible

### Manejo de Errores

- **Token expirado**: Retornar 401, frontend refresca
- **Token inválido**: Retornar 401, requerir re-login
- **Sin permisos Google Fit**: Retornar 403, solicitar re-autorización
- **Error de Google API**: Log error, retornar 500 con mensaje genérico

## Flujo de Re-autenticación

Si el usuario revoca permisos en Google:

1. Request a Google Fit retorna 401
2. Backend detecta token inválido
3. Backend marca usuario como "necesita re-autorización"
4. Frontend muestra mensaje y botón para re-autorizar
5. Usuario completa flujo OAuth nuevamente

## Testing

### Escenarios a Testear

1. Login exitoso con Google
2. Refresh token automático
3. Token expirado (401 handling)
4. Usuario nuevo vs usuario existente
5. Revocación de permisos
6. Múltiples dispositivos (mismo usuario)

## Consideraciones MVP

- Implementar flujo básico de OAuth
- Guardar tokens en BD (encriptados)
- JWT para autenticación de API
- Refresh automático de tokens de Google
- Manejo básico de errores

**No implementar en MVP:**
- Refresh de JWT automático (puede ser manual)
- Múltiples proveedores OAuth
- 2FA
- Sesiones avanzadas

