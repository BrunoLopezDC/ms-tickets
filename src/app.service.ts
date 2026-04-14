import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DATABASE_CONNECTION } from './db/database.module';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import * as schema from './db/schema';
import { eq } from 'drizzle-orm';

@Injectable()
export class AppService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: PostgresJsDatabase<typeof schema>,
  ) {}

  async getTickets() {
    const results = await this.db.query.tickets.findMany({
      with: {
        asignadoA: { columns: { nombreCompleto: true } },
      },
    });
    return results.map(t => ({
      ...t,
      asignadoA: t.asignadoA?.nombreCompleto || 'Sin asignar'
    }));
  }

  async crearTicket(data: any) {
    const nuevo = await this.db.insert(schema.tickets).values({
      titulo: data.titulo,
      descripcion: data.descripcion,
      prioridad: data.prioridad || 'media',
      idUsuarioAsignado: data.idUsuarioAsignado,
      fechaLimite: data.fechaLimite ? new Date(data.fechaLimite) : null,
    }).returning();
    return nuevo[0];
  }

async editarTicket(id: number, data: any) {
  // 1. Obtener estado anterior (Igual que antes)
  const ticketAnterior = await this.db.query.tickets.findFirst({
    where: eq(schema.tickets.idTicket, id),
  });

  if (!ticketAnterior) throw new NotFoundException('Ticket no encontrado');

  // 2. Tu lógica de fecha que ya funciona
  let fechaDb: Date | null = null;
  if (data.fechaLimite) {
    const d = new Date(data.fechaLimite);
    if (!isNaN(d.getTime())) fechaDb = d;
  }

  // 3. Update principal (Igual que antes)
  const actualizado = await this.db.update(schema.tickets)
    .set({
      titulo: data.titulo,
      descripcion: data.descripcion,
      estadoActual: data.estadoActual,
      prioridad: data.prioridad,
      idUsuarioAsignado: data.idUsuarioAsignado || null,
      fechaLimite: fechaDb,
      comentarios: data.comentarios,
      fechaActualizacion: new Date()
    })
    .where(eq(schema.tickets.idTicket, id))
    .returning();

  if (actualizado.length === 0) throw new NotFoundException('No se pudo actualizar el ticket');

  // 4. LÓGICA DE HISTORIAL: Aquí está la corrección del "never"
  // Le decimos a TS que es un arreglo de inserción para la tabla historialTickets
  const cambios: (typeof schema.historialTickets.$inferInsert)[] = [];
  
  const idModificador = data.idUsuarioModificador ? Number(data.idUsuarioModificador) : null;

  if (ticketAnterior.estadoActual !== data.estadoActual) {
    cambios.push({
      idTicket: id,
      idUsuarioModificador: idModificador,
      campoModificado: 'Estado',
      valorAnterior: String(ticketAnterior.estadoActual),
      valorNuevo: String(data.estadoActual)
    });
  }

  if (ticketAnterior.prioridad !== data.prioridad) {
    cambios.push({
      idTicket: id,
      idUsuarioModificador: idModificador,
      campoModificado: 'Prioridad',
      valorAnterior: String(ticketAnterior.prioridad),
      valorNuevo: String(data.prioridad)
    });
  }

  // 5. Insertar historial si hay cambios
  if (cambios.length > 0) {
    try {
      await this.db.insert(schema.historialTickets).values(cambios);
    } catch (e) {
      console.error('Error al insertar historial:', e);
    }
  }

  return actualizado[0];
}

  async eliminarTicket(id: number) {
    const eliminado = await this.db.delete(schema.tickets)
      .where(eq(schema.tickets.idTicket, id))
      .returning();
    if (!eliminado.length) throw new NotFoundException('Ticket no encontrado');
    return { mensaje: 'Ticket eliminado' };
  }

async getTicketById(id: number) {
  const result = await this.db.query.tickets.findFirst({
    where: eq(schema.tickets.idTicket, id),
    with: {
      asignadoA: { columns: { nombreCompleto: true } },
      historial: {
        with: { modificador: { columns: { nombreCompleto: true } } }
      }
    },
  });

  if (!result) throw new NotFoundException('Ticket no encontrado');

  // Devolvemos idTicket explícitamente y el nombre del asignado
  return {
    ...result,
    asignadoA: result.asignadoA?.nombreCompleto || 'Sin asignar'
  };
}
}