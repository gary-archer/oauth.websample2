#!/bin/bash

#####################
# Run the API gateway
#####################

cd "$(dirname "${BASH_SOURCE[0]}")"

export SERVER_CERT="$(cat ../certs/authsamples-dev.ssl.crt)"
export SERVER_KEY="$(cat ../certs/authsamples-dev.ssl.key)"

docker compose down 2>/dev/null
docker compose up --force-recreate --detach
