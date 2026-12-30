import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { readFile } from 'node:fs/promises';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    private memory: MemoryHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  async check() {
    const result = await this.health.check([
      () => this.db.pingCheck('database', { timeout: 1500 }),
      () => this.memory.checkHeap('memory_heap', 512 * 1024 * 1024),
      () => this.memory.checkRSS('memory_rss', 1024 * 1024 * 1024),
    ]);

    return {
      ...result,
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  @Get('backup')
  async backupStatus() {
    const statusFile = process.env.BACKUP_STATUS_FILE ?? '/backups/status.jsonl';
    try {
      const content = await readFile(statusFile, 'utf8');
      const lines = content.trim().split('\n').filter(Boolean);
      const lastLine = lines.at(-1);
      if (!lastLine) {
        return { available: false, reason: 'no_entries' };
      }
      const raw = JSON.parse(lastLine) as Record<string, unknown>;

      // Return only safe, sanitized fields from the JSONL record
      return {
        available: true,
        entry: {
          status: typeof raw.status === 'string' ? raw.status : 'unknown',
          timestamp: typeof raw.timestamp === 'string' ? raw.timestamp : null,
          file:
            typeof raw.file === 'string'
              ? raw.file.split('/').pop() ?? null
              : null,
          size_bytes:
            typeof raw.size_bytes === 'number' ? raw.size_bytes : null,
          duration_ms:
            typeof raw.duration_ms === 'number' ? raw.duration_ms : null,
        },
      };
    } catch {
      return { available: false, reason: 'unreadable' };
    }
  }
}
