.PHONY: all up down clean fclean ps logs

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
