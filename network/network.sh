#!/bin/bash
#
# Copyright IBM Corp All Rights Reserved
#
# SPDX-License-Identifier: Apache-2.0
#

export PATH=${PWD}/bin:$PATH
export FABRIC_CFG_PATH=${PWD}/configtx
export VERBOSE=false

. scripts/envVar.sh

function printHelp() {
  echo "Usage: "
  echo "  network.sh <Mode> [Flags]"
  echo "    Modes:"
  echo "      up            - Bring up Fabric orderers and peers"
  echo "      createChannel - Create and join channel"
  echo "      deployCC      - Deploy chaincode to channel"
  echo "      down          - Tear down Fabric network and clean crypto artifacts"
  echo "    Flags:"
  echo "      -c <channel name> - Name of channel (default: bankingchannel)"
  echo "      -ccn <name>       - Chaincode name (default: banking)"
  echo "      -ccp <path>       - Chaincode path (default: ../chaincode/banking)"
  echo "      -ccv <version>    - Chaincode version (default: 1.0)"
}

function clearContainers() {
  CONTAINER_IDS=$(docker ps -a | awk '($2 ~ /hyperledger/ || $2 ~ /couchdb/) {print $1}')
  if [ -z "$CONTAINER_IDS" -o "$CONTAINER_IDS" == " " ]; then
    echo "No containers available for deletion"
  else
    docker rm -f $CONTAINER_IDS
  fi
}

function removeUnwantedImages() {
  DOCKER_IMAGE_IDS=$(docker images | awk '($1 ~ /dev-peer.*/) {print $3}')
  if [ -z "$DOCKER_IMAGE_IDS" -o "$DOCKER_IMAGE_IDS" == " " ]; then
    echo "No fabric chaincode images available for deletion"
  else
    docker rmi -f $DOCKER_IMAGE_IDS
  fi
}

function createOrgs() {
  if [ -d "organizations/peerOrganizations" ]; then
    rm -rf organizations/peerOrganizations && rm -rf organizations/ordererOrganizations
  fi

  echo "Generating certificates using cryptogen..."
  
  echo "Generating OrdererOrg certificates..."
  cryptogen generate --config=./organizations/cryptogen/crypto-config-orderer.yaml --output="organizations"
  
  echo "Generating Org1 certificates..."
  cryptogen generate --config=./organizations/cryptogen/crypto-config-org1.yaml --output="organizations"
  
  echo "Generating Org2 certificates..."
  cryptogen generate --config=./organizations/cryptogen/crypto-config-org2.yaml --output="organizations"

  echo "Certificates generated successfully."
}

function networkUp() {
  createOrgs
  
  COMPOSE_FILES="-f compose/docker-compose-test-net.yaml -f compose/docker-compose-couch.yaml"
  
  echo "Starting docker containers for SmartBFT orderers, peers, and CouchDB..."
  docker compose ${COMPOSE_FILES} up -d 2>&1
  
  docker ps
  if [ $? -ne 0 ]; then
    echo "ERROR: Unable to start network"
    exit 1
  fi
  echo "Fabric network with SmartBFT orderers and Bank peers is UP!"
}

function createChannel() {
  scripts/createChannel.sh $CHANNEL_NAME $CLI_DELAY $MAX_RETRY $VERBOSE
}

function deployCC() {
  scripts/deployCC.sh $CHANNEL_NAME $CC_NAME $CC_SRC_PATH $CC_VERSION $CC_SEQUENCE $CC_INIT_FCN $CC_END_POLICY $CC_COLL_CONFIG $CLI_DELAY $MAX_RETRY $VERBOSE
}

function networkDown() {
  COMPOSE_FILES="-f compose/docker-compose-test-net.yaml -f compose/docker-compose-couch.yaml"
  docker compose ${COMPOSE_FILES} down --volumes --remove-orphans
  clearContainers
  removeUnwantedImages
  rm -rf channel-artifacts organizations/peerOrganizations organizations/ordererOrganizations
  rm -f log.txt banking.tar.gz
  echo "Fabric network destroyed and cleaned up."
}

## Parse flags
CHANNEL_NAME="bankingchannel"
CC_NAME="banking"
CC_SRC_PATH="../chaincode/banking"
CC_VERSION="1.0"
CC_SEQUENCE="1"
CC_INIT_FCN="InitLedger"
CLI_DELAY=3
MAX_RETRY=5

MODE=$1
shift

while [[ $# -ge 1 ]] ; do
  key="$1"
  case $key in
  -c )
    CHANNEL_NAME="$2"
    shift
    ;;
  -ccn )
    CC_NAME="$2"
    shift
    ;;
  -ccp )
    CC_SRC_PATH="$2"
    shift
    ;;
  -ccv )
    CC_VERSION="$2"
    shift
    ;;
  * )
    echo "Unknown flag: $key"
    printHelp
    exit 1
    ;;
  esac
  shift
done

if [ "$MODE" == "up" ]; then
  networkUp
elif [ "$MODE" == "createChannel" ]; then
  createChannel
elif [ "$MODE" == "deployCC" ]; then
  deployCC
elif [ "$MODE" == "down" ]; then
  networkDown
else
  printHelp
  exit 1
fi
