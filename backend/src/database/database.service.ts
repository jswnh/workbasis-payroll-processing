import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from './database.repository.js';

@Injectable()
export class DatabaseService {
  constructor(private readonly repository: DatabaseRepository) {}

  checkConnection(): Promise<boolean> {
    return this.repository.isAvailable();
  }
}
