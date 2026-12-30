.PHONY: all clean fclean ps logs cert dev re migration-generate migration-run migration-revert migration-show backups verify-restore

BACKEND_DIR = backend
BACKUP_CONTAINER = ft_transcendence_backup
VERIFY_SCRIPT = ./infrastructure/backup/verify-backup.sh
RESTORE_SCRIPT = ./infrastructure/backup/restore.sh

all: cert
	docker compose -f compose.yaml up -d --build

clean:
	docker compose down

fclean:
	docker compose down -v --remove-orphans

ps:
	docker compose -f compose.yaml ps

logs:
	docker compose -f compose.yaml logs -f

cert:
	./infrastructure/nginx/generate-dev-cert.sh

dev: all
	docker compose up db -d

re: fclean all

migration-generate:
	@test -n "$(name)" || (echo "Usage: make migration-generate name=AddWallet"; exit 1)
	cd $(BACKEND_DIR) && npm run migration:generate -- src/database/migrations/$(name)

migration-run:
	cd $(BACKEND_DIR) && npm run migration:run

migration-revert:
	cd $(BACKEND_DIR) && npm run migration:revert

migration-show:
	cd $(BACKEND_DIR) && npm run migration:show

backups:
	@docker exec $(BACKUP_CONTAINER) sh -c 'ls -lh /backups 2>/dev/null || true'

restore:
	@test -n "$(file)" || (echo "Usage: make restore file=<name>.dump"; exit 1)
	$(VERIFY_SCRIPT) "$(file)"
	$(RESTORE_SCRIPT) "$(file)"
