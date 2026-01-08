# Checklist de Auditoría de Producción: Chat Realtime

Este documento define los criterios de aceptación técnica para el módulo de chat.
**Cualquier fallo (❌) bloquea el despliegue.**

## 1. Arquitectura de Canales (Channels)
- [ ] **Unicidad**: ¿Existe exactamente **un** channel (`room:{id}`) por chat activo?
- [ ] **Persistencia**: ¿El channel se crea en `mount` y se destruye en `unmount`?
- [ ] **Reutilización**: ¿Se usa la misma instancia del channel para recibir Y enviar?
- [ ] **Aislamiento**: ¿Los mensajes del Chat A nunca aparecen en el Chat B?

## 2. Flujo de Envío (Single Pipe Protocol)
- [ ] **Zero-Allocation**: ¿Se garantiza que `handleSend` NO crea nuevos objetos `channel`?
- [ ] **Atomicidad**: ¿El envío por WebSocket y la persistencia en DB son procesos paralelos independientes?
- [ ] **Validación de Estado**: ¿Se verifica que el socket esté conectado antes de enviar?

## 3. Experiencia de Usuario (UX)
- [ ] **Instantaneidad**: ¿El mensaje propio aparece en <10ms (Optimistic UI)?
- [ ] **Latencia de Red**: ¿El mensaje ajeno aparece en <100ms (Broadcast)?
- [ ] **Zero-Refresh**: ¿Es posible mantener una conversación fluida sin tocar F5 nunca?
- [ ] **Live Updates**: ¿La lista de chats (`/matches`) sube el chat activo al tope automáticamente?

## 4. Integridad de Datos
- [ ] **Deduplicación**: ¿Existe lógica `if (exists) return` para evitar mensajes dobles?
- [ ] **Orden Cronológico**: ¿Se ordenan los mensajes por `created_at` y no por orden de llegada?
- [ ] **Consistencia**: ¿Al recargar la página, el historial coincide exactamente con lo visto en realtime?
- [ ] **Rollback**: ¿Si falla la DB, desaparece el mensaje optimista y se muestra error?

---
**Estado de Auditoría**: [PENDIENTE / APROBADO]
**Fecha**: ____________________
**Auditor**: ____________________
