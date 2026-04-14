import { pgSchema, bigserial, varchar, text, timestamp, bigint } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const seguridadSchema = pgSchema('seguridad');

// 1. Tabla de Usuarios (Necesitamos la referencia para los Joins)
export const usuariosSistema = seguridadSchema.table('usuarios_sistema', {
  idUsuario: bigserial('id_usuario', { mode: 'number' }).primaryKey(),
  nombreCompleto: varchar('nombre_completo', { length: 120 }).notNull(),
  correoElectronico: varchar('correo_electronico', { length: 150 }).notNull(),
});

// 2. Tabla de Tickets
export const tickets = seguridadSchema.table('tickets', {
  idTicket: bigserial('id_ticket', { mode: 'number' }).primaryKey(),
  titulo: varchar('titulo', { length: 200 }).notNull(),
  descripcion: text('descripcion').notNull(),
  estadoActual: varchar('estado_actual', { length: 50 }).notNull().default('abierto'),
  prioridad: varchar('prioridad', { length: 50 }).notNull().default('media'),
  idUsuarioAsignado: bigint('id_usuario_asignado', { mode: 'number' }).references(() => usuariosSistema.idUsuario),
  fechaLimite: timestamp('fecha_limite', { withTimezone: true }),
  comentarios: text('comentarios'),
  fechaCreacion: timestamp('fecha_creacion', { withTimezone: true }).notNull().defaultNow(),
  fechaActualizacion: timestamp('fecha_actualizacion', { withTimezone: true }).notNull().defaultNow(),
});

// 3. Tabla de Historial
export const historialTickets = seguridadSchema.table('historial_tickets', {
  idHistorial: bigserial('id_historial', { mode: 'number' }).primaryKey(),
  idTicket: bigint('id_ticket', { mode: 'number' }).notNull().references(() => tickets.idTicket),
  idUsuarioModificador: bigint('id_usuario_modificador', { mode: 'number' }).references(() => usuariosSistema.idUsuario),
  campoModificado: varchar('campo_modificado', { length: 100 }).notNull(),
  valorAnterior: text('valor_anterior'),
  valorNuevo: text('valor_nuevo'),
  fechaCambio: timestamp('fecha_cambio', { withTimezone: true }).notNull().defaultNow(),
});

// Definimos las relaciones para que Drizzle haga los Joins automáticamente
export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  asignadoA: one(usuariosSistema, {
    fields: [tickets.idUsuarioAsignado],
    references: [usuariosSistema.idUsuario],
  }),
  historial: many(historialTickets),
}));

// Agrega esta relación que falta para que el historial reconozca al usuario modificador
export const historialTicketsRelations = relations(historialTickets, ({ one }) => ({
  modificador: one(usuariosSistema, {
    fields: [historialTickets.idUsuarioModificador],
    references: [usuariosSistema.idUsuario],
  }),
  ticket: one(tickets, {
    fields: [historialTickets.idTicket],
    references: [tickets.idTicket],
  }),
}));