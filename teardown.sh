#!/bin/bash

#######################################################
# Free resources once your are finished running the SPA
#######################################################

cd "$(dirname "${BASH_SOURCE[0]}")"

export SERVER_CERT='x'
export SERVER_KEY='x'

cd gateway
docker compose down