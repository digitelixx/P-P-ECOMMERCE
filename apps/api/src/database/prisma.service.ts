import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';

@Injectable()
export class PrismaService {
  createClient(db: D1Database): PrismaClient {
    const adapter = new PrismaD1(db);
    return new PrismaClient({ adapter });
  }
}
