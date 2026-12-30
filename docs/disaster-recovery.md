# Disaster Recovery Runbook

## Scope & Architecture

This runbook covers PostgreSQL backup automation, non-destructive restore verification, in-place recovery, and failure handling for `ft_transcendence`.

- **Database service:** `ft_transcendence_db` (`postgres:17-alpine`), configured via `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`.
- **Backup service:** `ft_transcendence_backup` (`postgres:17-alpine`), kept outside the critical `depends_on` startup chain for `backend` and `nginx`.
- **Backup scripts:** `infrastructure/backup/backup.sh`, `infrastructure/backup/restore.sh`, and `infrastructure/backup/verify-restore.sh`.
- **Artifacts:** Custom-format archives (`*.dump`, created with `pg_dump -Fc`), TOC checks (`pg_restore -l`), and JSON-lines audit logs (`status.jsonl`) persisted outside the DB container's ephemeral layer. Ensure backup artifacts remain gitignored.

## Automated Backups (`backup.sh`)

Scheduled runs execute inside `ft_transcendence_backup` using `pg_dump -Fc`, validate the archive header/TOC with `pg_restore -l`, prune expired archives according to retention policy, and append status records to `/backups/status.jsonl`.

### Operational Checks

```sh
# Confirm the backup worker is running and healthy
docker compose ps -a backup

# Inspect the most recent backup log entries
docker compose exec -T backup tail -n 10 /backups/status.jsonl

# List available dump artifacts
docker compose exec -T backup ls -lh /backups/*.dump
