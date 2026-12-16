.PHONY: all clean fclean ps logs cert dev-db re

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

dev-db:
	docker compose up db

re: fclean all
