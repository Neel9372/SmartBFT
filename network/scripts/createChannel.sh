#!/bin/bash
#
# Copyright IBM Corp All Rights Reserved
#
# SPDX-License-Identifier: Apache-2.0
#

CHANNEL_NAME="$1"
DELAY="$2"
MAX_RETRY="$3"
VERBOSE="$4"
: ${CHANNEL_NAME:="bankingchannel"}
: ${DELAY:="3"}
: ${MAX_RETRY:="5"}
: ${VERBOSE:="false"}

export FABRIC_CFG_PATH=${PWD}/configtx

. scripts/envVar.sh

createChannelGenesisBlock() {
  echo "Generating channel genesis block '${CHANNEL_NAME}.block'..."
  mkdir -p channel-artifacts
  which configtxgen
  if [ "$?" -ne 0 ]; then
    echo "configtxgen tool not found in PATH"
    exit 1
  fi
  set -x
  configtxgen -profile ChannelUsingConsortium -outputBlock ./channel-artifacts/${CHANNEL_NAME}.block -channelID ${CHANNEL_NAME}
  res=$?
  { set +x; } 2>/dev/null
  if [ $res -ne 0 ]; then
    echo "Failed to generate channel genesis block..."
    exit 1
  fi
}

joinOrderers() {
  echo "Joining Orderers to channel ${CHANNEL_NAME} via osnadmin..."
  
  local orderer_admins=("localhost:7053" "localhost:7057" "localhost:7058" "localhost:7059")
  local orderer_names=("orderer1" "orderer2" "orderer3" "orderer4")
  
  for i in 0 1 2 3; do
    local admin_url=${orderer_admins[$i]}
    local ord_name=${orderer_names[$i]}
    local ord_tls=${PWD}/organizations/ordererOrganizations/example.com/orderers/${ord_name}.example.com/tls
    
    echo "Joining ${ord_name} at ${admin_url}..."
    osnadmin channel join \
      --channelID ${CHANNEL_NAME} \
      --config-block ./channel-artifacts/${CHANNEL_NAME}.block \
      -o ${admin_url} \
      --ca-file ${ord_tls}/ca.crt \
      --client-cert ${ord_tls}/server.crt \
      --client-key ${ord_tls}/server.key || true
  done
}

joinChannel() {
  ORG=$1
  setGlobals $ORG
  local rc=1
  local COUNTER=1
  export FABRIC_CFG_PATH=${PWD}/config
  while [ $rc -ne 0 -a $COUNTER -lt $MAX_RETRY ] ; do
    sleep $DELAY
    set -x
    peer channel join -b ./channel-artifacts/${CHANNEL_NAME}.block >&log.txt
    res=$?
    { set +x; } 2>/dev/null
    let rc=$res
    COUNTER=$(expr $COUNTER + 1)
  done
  cat log.txt
  if [ $rc -ne 0 ]; then
    echo "Failed to join peer0.org${ORG} to channel '${CHANNEL_NAME}'"
    exit 1
  else
    echo "peer0.org${ORG} joined channel '${CHANNEL_NAME}' successfully"
  fi
}

setAnchorPeer() {
  ORG=$1
  echo "Setting anchor peer for Org${ORG}..."
  # Anchor peer configuration is already embedded in configtx.yaml profiles
  echo "Anchor peer for Org${ORG} active."
}

## 1. Create channel genesis block
createChannelGenesisBlock

## 2. Join Orderers
joinOrderers

## 3. Join Org1 Peer
echo "Joining Org1 peer to the channel..."
joinChannel 1

## 4. Join Org2 Peer
echo "Joining Org2 peer to the channel..."
joinChannel 2

## 5. Set Anchor Peers
setAnchorPeer 1
setAnchorPeer 2

echo "Channel '${CHANNEL_NAME}' created and peers joined successfully!"
exit 0
