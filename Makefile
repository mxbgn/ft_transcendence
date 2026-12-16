.PHONY: all up down clean fclean ps logs migration-generate migration-run migration-revert migration-show

BACKEND_DIR = backend

all: up

up:
	docker compose -f compose.yaml up -d --build

down:
	docker compose down

clean: down

fclean:
	docker compose down -v --remove-orphans

ps:
	docker compose -f compose.yaml ps

logs:
	docker compose -f compose.yaml logs -f

migration-generate:
	cd $(BACKEND_DIR) && npm run migration:generate -- $(name)

migration-run:
	cd $(BACKEND_DIR) && npm run migration:run

migration-revert:
	cd $(BACKEND_DIR) && npm run migration:revert

migration-show:
	cd $(BACKEND_DIR) && npm run migration:show
