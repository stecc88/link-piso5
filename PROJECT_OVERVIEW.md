# Project Overview: PisoLink Realtime Chat

## 1. Qué es el proyecto
PisoLink es una plataforma de conexión inmobiliaria que facilita la comunicación directa entre usuarios (buscadores y propietarios/agentes). 
El módulo de chat resuelve el problema de la **latencia en la comunicación**: permite negociaciones instantáneas sin depender de refrescos de página ni correos electrónicos lentos, replicando la experiencia fluida de aplicaciones nativas como WhatsApp.

## 2. Stack Tecnológico
*   **Frontend**: Next.js 14+ (App Router), React Server Components, Tailwind CSS, Lucide Icons.
*   **State Management**: Zustand (para estado global de notificaciones y UI efímera).
*   **Backend / BaaS**: Supabase (PostgreSQL, Auth, Realtime).
*   **Realtime**: Supabase Realtime (WebSockets sobre PostgreSQL Replication y Broadcast).
*   **Auth**: Supabase Auth (Integración nativa con RLS).

## 3. Arquitectura General
La arquitectura sigue el patrón **"Single Pipe Hybrid"**:
*   **Persistencia (DB)**: Los mensajes se guardan en PostgreSQL via Server Actions para seguridad y consistencia histórica.
*   **Comunicación (Realtime)**: Los mensajes se transmiten instantáneamente via Canales Broadcast de Supabase para latencia <100ms.
*   **Notificaciones**: Sistema jerárquico de eventos (Global -> Usuario -> Chat) gestionado por un Store Global en el cliente que se sincroniza con eventos WebSocket.

## 4. Decisiones Técnicas Clave
*   **WebSockets (Broadcast) vs Polling**: Se eligió Broadcast para evitar la carga innecesaria en la base de datos que generaría el polling y para ofrecer una experiencia verdaderamente instantánea.
*   **Unread State Global en Memoria**: Para mantener la UI ágil, el estado de "no leídos" se calcula en el cliente basado en eventos entrantes. Esto evita queries pesadas (`SELECT count(*)`) constantes a la DB en cada navegación.
*   **Separación de Canales**: 
    *   `room:{id}`: Canal síncrono para el chat activo.
    *   `user_notifications:{id}`: Canal asíncrono para avisos globales (badges, sonidos).

## 5. Seguridad
*   **RLS (Row Level Security)**: La base de datos protege los datos a nivel de fila. Un usuario solo puede leer/escribir en chats donde su ID está en `user_a` o `user_b`.
*   **Validación de Servidor**: `sendMessage` es un Server Action que valida la sesión (`getUser`) antes de insertar, ignorando cualquier ID manipulado desde el cliente.
*   **Cliente Restringido**: El frontend solo tiene acceso a claves públicas (`anon`). No existen claves de servicio (`service_role`) en el código cliente.

## 6. Escalabilidad
*   **Con 10k usuarios**: 
    *   **Postgres**: Escalaría bien gracias a que el chat no hace polling. La carga es solo por escritura (INSERT) y lectura inicial (SELECT).
    *   **Realtime**: Supabase maneja millones de conexiones concurrentes. El uso de canales segmentados (`room:{id}`) evita el ruido de "broadcast global".
*   **Mejoras Futuras**: 
    *   Implementar "Presence" para estados de "Escribiendo..." y "En línea".
    *   Mover el envío de notificaciones (`user_notifications`) a un Trigger de Base de Datos o Edge Function para mayor seguridad y garantía de entrega offline (Push Notifications).

## 7. Qué demuestra este proyecto
Este desarrollo valida habilidades de **Ingeniería Frontend Avanzada** y **Arquitectura de Sistemas Distribuidos**:
*   **Gestión de Estado Compleja**: Sincronización entre UI, Store Global y Eventos de Red.
*   **Optimistic UI Patterns**: Feedback inmediato con rollback en caso de error.
*   **Race Condition Handling**: Prevención de mensajes duplicados y gestión de ciclos de vida de sockets.
*   **UX/DX Balance**: Implementación de características "delightful" (sonidos, badges animados) sin sacrificar la mantenibilidad del código.
