# Disaster Recovery

How to back up the database, check a backup and restore it. Run all commands from the repository root.
Backups are stored on the same machine as the database. If that disk is lost, so are they. Copy important dumps somewhere else.

## Backups

A separate backup service copies the database at a regular interval set in `.env`. The copy is a consistent snapshot, so the app can keep running and writing while it's made.
A new copy only counts if the file isn't empty and PostgreSQL can read its table of contents. That catches broken or cut-off files early, but only a test restore proves data integrity.

Old copies are deleted after the retention period and a new backup has succeeded. Each attempt is recorded in a short status log.
The app doesn't depend on the backup service, so it keeps running if backups fail.

```sh
make ps
docker compose exec backup tail -n 5 /backups/status.jsonl
make backups
```

## Restoring

This overwrites the live database, and the app is down while it runs.
For a quick restore, `make restore file=<name>.dump` verifies the dump and then restores it. It does not pause the backup worker.
Verifying a backup restores it into a temporary PostgreSQL database, checks that the restore succeeds, counts public tables, then drops the temporary database.
The restore script stops `backend`, `frontend` and `nginx`, runs `pg_restore`, and starts them again if it succeeds.
Live database is deleted and restored to the backup and owned by the app's database user. Custom ownership and permissions don't carry over.

```sh
make backups
./infrastructure/backup/verify-backup.sh <name>.dump
./infrastructure/backup/restore.sh <name>.dump
```

## Troubleshooting

| What you see | What to do |
| :--- | :--- |
| Verification fails | Don't restore that file. Test an older one. |
| Restore hangs | Something else is probably using the database, such as a `psql` session or a backend running outside Docker. Close it. |
| App is unhealthy after a restore | Check `make logs` and `make migration-show`. If the data is wrong, restore another dump. |
| Last backup says `failed` | Check `docker compose logs backup` and free disk space. |
