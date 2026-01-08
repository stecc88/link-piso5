# 🛡️ REALTIME AUDIT CONTRACT

> **ESTADO**: OBLIGATORIO
> **APLICABILIDAD**: Todo Pull Request que toque `chat-interface.js`, `chat-list.js` o lógica de Realtime.

Este documento define las leyes inmutables del sistema de chat. Si el código viola **cualquiera** de estos puntos, el PR debe ser rechazado automáticamente.

---

## 1. Arquitectura de Conexión (Connection Layer)

### 🔴 Regla del Singleton
- **Requisito**: Debe existir **exactamente UNA** instancia de `RealtimeChannel` por chat activo.
- **Validación**:
  - ❌ `supabase.channel()` llamado dentro de `handleSend`.
  - ❌ `supabase.channel()` llamado en el cuerpo del componente (render loop).
  - ✅ `supabase.channel()` llamado SOLO dentro de `useEffect` con dependencia `[chatId]`.

### 🔴 Regla de Limpieza (Cleanup)
- **Requisito**: Todo canal abierto debe cerrarse explícitamente al desmontar.
- **Validación**:
  - ❌ `useEffect` sin `return`.
  - ✅ `useEffect` retorna `() => supabase.removeChannel(channel)`.

---

## 2. Protocolo de Envío (Transmission Layer)

### 🔴 Regla "Single Pipe"
- **Requisito**: Se debe usar el canal persistente para enviar mensajes. Prohibido abrir canales nuevos para enviar.
- **Validación**:
  - ❌ `const ch = supabase.channel('temp'); ch.subscribe(); ch.send(...)`
  - ✅ `channelRef.current.send(...)` usando la referencia del efecto.

### 🔴 Regla de Orden de Operaciones
- **Requisito**: UI -> Broadcast -> DB.
- **Validación**:
  - ❌ Esperar `await saveToDB()` antes de hacer `channel.send()`.
  - ✅ Optimistic Update y Broadcast ocurren síncronamente antes del `await`.

---

## 3. Integridad de Datos (Data Layer)

### 🔴 Regla de Deduplicación
- **Requisito**: El cliente debe ser inmune a mensajes duplicados.
- **Validación**:
  - ✅ Existencia de `if (messages.some(m => m.id === newMsg.id)) return;` en el handler de recepción.

### 🔴 Regla de Ordenamiento
- **Requisito**: El orden visual debe depender del tiempo, no de la llegada por red.
- **Validación**:
  - ✅ Array ordenado por `created_at` o `timestamp` antes de renderizar.

---

## 4. Experiencia de Usuario (UX Layer)

### 🔴 Regla Zero-Refresh
- **Requisito**: El flujo completo de conversación debe funcionar sin recargar la página.
- **Validación**:
  - ✅ Mensaje enviado aparece en <100ms en el receptor.
  - ✅ Lista de chats (`/matches`) se actualiza y reordena automáticamente al recibir mensaje.

---

## ✅ Firma de Aprobación
Solo firmar si se cumplen los 8 puntos anteriores.

- [ ] Arquitectura Verificada
- [ ] Pruebas Manuales (2 navegadores) Exitosas
- [ ] Sin Errores de Consola (Duplicate Channel / Max Listeners)

**Fecha**: ________________
