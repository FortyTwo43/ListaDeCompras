import { IMedidaRepository } from '../../domain/repositories/IMedidaRepository';
import { Medida } from '../../domain/entities/Medida';
import { SQLiteDatabase } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';

type MedidaRow = {
  id: string;
  nombre: string;
  eliminado: number | boolean;
};

export class SQLiteMedidaRepository implements IMedidaRepository {
  constructor(private db: SQLiteDatabase) {}

  private mapToEntity(row: MedidaRow): Medida {
    return {
      id: row.id,
      nombre: row.nombre,
      eliminado: Boolean(row.eliminado),
    };
  }

  async getAll(): Promise<Medida[]> {
    const rows = await this.db.getAllAsync<MedidaRow>('SELECT * FROM Medida;');
    return rows.map(row => this.mapToEntity(row));
  }

  async getDeleted(): Promise<Medida[]> {
    const rows = await this.db.getAllAsync<MedidaRow>('SELECT * FROM Medida WHERE eliminado = 1;');
    return rows.map(row => this.mapToEntity(row));
  }

  async getNotDeleted(): Promise<Medida[]> {
    const rows = await this.db.getAllAsync<MedidaRow>('SELECT * FROM Medida WHERE eliminado = 0;');
    return rows.map(row => this.mapToEntity(row));
  }

  async getById(id: string): Promise<Medida | null> {
    const result = await this.db.getFirstAsync<MedidaRow>('SELECT * FROM Medida WHERE id = ?;', [id]);
    return result ? this.mapToEntity(result) : null;
  }

  async create(entity: Omit<Medida, 'id' | 'eliminado'>): Promise<Medida> {
    const id = Crypto.randomUUID();
    const nuevaMedida: Medida = { id, ...entity, eliminado: false };

    await this.db.runAsync(
      'INSERT INTO Medida (id, nombre, eliminado) VALUES (?, ?, 0);',
      [nuevaMedida.id, nuevaMedida.nombre]
    );

    return nuevaMedida;
  }

  async update(id: string, entity: Partial<Medida>): Promise<Medida> {
    const current = await this.getById(id);
    if (!current) throw new Error(`Medida con id ${id} no encontrada.`);

    const updated: Medida = { ...current, ...entity };

    await this.db.runAsync(
      'UPDATE Medida SET nombre = ?, eliminado = ? WHERE id = ?;',
      [updated.nombre, updated.eliminado ? 1 : 0, id]
    );

    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.db.runAsync('UPDATE Medida SET eliminado = 1 WHERE id = ?;', [id]);
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync('DELETE FROM Medida WHERE id = ?;', [id]);
  }
}
