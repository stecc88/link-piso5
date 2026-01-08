# Checklist de QA Manual - PisoLink v1.0

> **Objetivo**: Validar que PisoLink funciona para usuarios reales antes de cualquier deploy.
> **Estado**: FASE 10.5 - TESTING MANUAL

## 1. Autenticación (Auth)
- [ ] **Sign Up**: Crear cuenta con email válido -> Redirección correcta o mensaje de confirmación.
- [ ] **Sign In**: Login con credenciales válidas -> Acceso a Home (o Onboarding).
- [ ] **Sesión**: Recargar página (F5) -> La sesión se mantiene activa.
- [ ] **Protección**: Acceder a `/` o `/onboarding` sin sesión -> Redirección forzada a `/login`.
- [ ] **Logout**: Click en Logout -> Redirección a `/login` y destrucción de sesión local.

## 2. Onboarding (Flujo Crítico)
- [ ] **Estado Inicial**: Usuario nuevo es redirigido obligatoriamente a `/onboarding` desde `/`.
- [ ] **Persistencia**: Completar pasos, recargar a mitad -> El wizard gestiona el estado (o reinicia limpiamente).
- [ ] **Bloqueo**: Intentar navegar a `/` sin completar onboarding -> Redirección a `/onboarding`.
- [ ] **Completado**: Finalizar wizard -> Acceso permitido a Discovery (`/`).

## 3. Matching (Feature Central)
- [ ] **Discovery**: Se cargan tarjetas de otros usuarios (no la mía, no repetidos).
- [ ] **Like/Pass**: Botones funcionan y eliminan la tarjeta de la pila (Optimistic UI).
- [ ] **Match Bilateral**:
    - Usuario A da Like a Usuario B.
    - Usuario B da Like a Usuario A.
    - **Resultado**: Modal "It's a Match!" aparece para el segundo usuario.

## 4. Chat (Realtime)
- [ ] **Acceso Restringido**: Solo accesible si existe match.
- [ ] **Envío**: Mensajes propios aparecen inmediatamente (derecha, azul).
- [ ] **Recepción (Realtime)**: Mensajes del otro usuario aparecen sin recargar (izquierda, gris).
- [ ] **Persistencia**: Salir y volver al chat -> El historial de mensajes se carga correctamente.

## ⚠️ Casos BLOQUEANTES (STOP SHIP)
Si ocurre cualquiera de estos, **el test se considera FALLIDO**:
- [ ] **Loops de redirección** (Navegador se queda cargando infinitamente entre rutas).
- [ ] **Pantallas en blanco** (White screen of death / Error de React no controlado).
- [ ] **Estados inconsistentes** (Usuario logueado pero API dice 401).
- [ ] **Chat sin Match** (Poder enviar mensaje a usuario random manipulando URL).
- [ ] **Pérdida de sesión** (Tener que loguearse cada vez que se refresca).

## ✅ Criterio de Aprobación
- [ ] Todos los checks de funcionalidad (1-4) están marcados.
- [ ] **NINGÚN** caso bloqueante ha ocurrido.

---
**Instrucciones**: Ejecutar `npm run dev`. Usar dos navegadores (o modo incógnito) para simular la interacción entre dos usuarios.
