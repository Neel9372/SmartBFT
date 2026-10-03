#!/bin/bash
#
# Copyright IBM Corp All Rights Reserved
#
# SPDX-License-Identifier: Apache-2.0
#

CHANNEL_NAME=${1:-"bankingchannel"}
CC_NAME=${2:-"banking"}
CC_SRC_PATH=${3:-"../chaincode/banking"}
CC_VERSION=${4:-"1.0"}
CC_SEQUENCE=${5:-"1"}
CC_INIT_FCN=${6:-"InitLedger"}
CC_END_POLICY=${7:-"NA"}
CC_COLL_CONFIG=${8:-"NA"}
DELAY=${9:-"3"}
MAX_RETRY=${10:-"5"}
VERBOSE=${11:-"false"}

println() {
  echo -e "$1"
}

export FABRIC_CFG_PATH=${PWD}/config

. scripts/envVar.sh

packageChaincode() {
  set -x
  peer lifecycle chaincode package ${CC_NAME}.tar.gz --path ${CC_SRC_PATH} --lang golang --label ${CC_NAME}_${CC_VERSION} >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
  if [ $res -ne 0 ]; then
    echo "Chaincode packaging has failed"
    exit 1
  fi
  echo "Chaincode is packaged into ${CC_NAME}.tar.gz"
}

installChaincode() {
  ORG=$1
  setGlobals $ORG
  set -x
  peer lifecycle chaincode install ${CC_NAME}.tar.gz >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
  if [ $res -ne 0 ]; then
    echo "Chaincode installation on peer0.org${ORG} has failed"
    exit 1
  fi
  echo "Chaincode is installed on peer0.org${ORG}"
}

queryInstalled() {
  ORG=$1
  setGlobals $ORG
  set -x
  peer lifecycle chaincode queryinstalled >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
  PACKAGE_ID=$(sed -n "/${CC_NAME}_${CC_VERSION}/{s/^Package ID: //; s/, Label:.*$//; p;}" log.txt)
  echo "PackageID is ${PACKAGE_ID}"
  if [ -z "$PACKAGE_ID" ]; then
    echo "Query installed on peer0.org${ORG} failed"
    exit 1
  fi
}

approveForMyOrg() {
  ORG=$1
  setGlobals $ORG
  set -x
  peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride orderer1.example.com --tls --cafile "$ORDERER_CA" --channelID $CHANNEL_NAME --name ${CC_NAME} --version ${CC_VERSION} --package-id ${PACKAGE_ID} --sequence ${CC_SEQUENCE} --init-required >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
  if [ $res -ne 0 ]; then
    echo "Chaincode definition approval for Org${ORG} has failed"
    exit 1
  fi
  echo "Chaincode definition approved for Org${ORG}"
}

checkCommitReadiness() {
  ORG=$1
  setGlobals $ORG
  echo "Checking commit readiness on peer0.org${ORG}..."
  set -x
  peer lifecycle chaincode checkcommitreadiness --channelID $CHANNEL_NAME --name ${CC_NAME} --version ${CC_VERSION} --sequence ${CC_SEQUENCE} --init-required --output json >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
}

commitChaincodeDefinition() {
  parsePeerConnectionParameters 1 2
  set -x
  peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride orderer1.example.com --tls --cafile "$ORDERER_CA" --channelID $CHANNEL_NAME --name ${CC_NAME} "${PEER_CONN_PARMS[@]}" --version ${CC_VERSION} --sequence ${CC_SEQUENCE} --init-required >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
  if [ $res -ne 0 ]; then
    echo "Chaincode definition commit failed"
    exit 1
  fi
  echo "Chaincode definition committed on channel '${CHANNEL_NAME}'"
}

queryCommitted() {
  ORG=$1
  setGlobals $ORG
  set -x
  peer lifecycle chaincode querycommitted --channelID $CHANNEL_NAME --name ${CC_NAME} >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
}

chaincodeInvokeInit() {
  parsePeerConnectionParameters 1 2
  set -x
  peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer1.example.com --tls --cafile "$ORDERER_CA" -C $CHANNEL_NAME -n ${CC_NAME} "${PEER_CONN_PARMS[@]}" --isInit -c '{"function":"InitLedger","Args":[]}' >&log.txt
  res=$?
  { set +x; } 2>/dev/null
  cat log.txt
  if [ $res -ne 0 ]; then
    echo "InitLedger invocation on channel '${CHANNEL_NAME}' failed"
    exit 1
  fi
  echo "InitLedger invoked successfully on channel '${CHANNEL_NAME}'"
}

## 1. Package Chaincode
packageChaincode

## 2. Install on Org1 & Org2
installChaincode 1
installChaincode 2

## 3. Query installed
queryInstalled 1

## 4. Approve for Org1 & Org2
approveForMyOrg 1
approveForMyOrg 2

## 5. Check commit readiness
checkCommitReadiness 1

## 6. Commit Definition
commitChaincodeDefinition

## 7. Query committed
queryCommitted 1

## 8. Invoke InitLedger
chaincodeInvokeInit

echo "Chaincode ${CC_NAME} deployed and initialized successfully on ${CHANNEL_NAME}!"
exit 0
