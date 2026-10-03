#!/bin/bash
#
# Helper script to test banking chaincode queries and invocations
#

export PATH=${PWD}/bin:$PATH
export FABRIC_CFG_PATH=${PWD}/config

. scripts/envVar.sh
setGlobals 1

echo "=== 1. Querying All Accounts ==="
peer chaincode query -C bankingchannel -n banking -c '{"function":"GetAllAccounts","Args":[]}' | jq .

echo ""
echo "=== 2. Querying Account ACC1001 ==="
peer chaincode query -C bankingchannel -n banking -c '{"function":"GetAccount","Args":["ACC1001"]}' | jq .

echo ""
echo "=== 3. Testing Deposit $500 to ACC1001 ==="
parsePeerConnectionParameters 1 2
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer1.example.com --tls --cafile "$ORDERER_CA" -C bankingchannel -n banking "${PEER_CONN_PARMS[@]}" -c '{"function":"Deposit","Args":["ACC1001","500","Salary Deposit"]}'

sleep 2

echo ""
echo "=== 4. Querying Updated Balance for ACC1001 ==="
peer chaincode query -C bankingchannel -n banking -c '{"function":"GetBalance","Args":["ACC1001"]}'

echo ""
echo "=== 5. Testing Transfer $250 from ACC1001 to ACC1002 ==="
peer chaincode invoke -o localhost:7050 --ordererTLSHostnameOverride orderer1.example.com --tls --cafile "$ORDERER_CA" -C bankingchannel -n banking "${PEER_CONN_PARMS[@]}" -c '{"function":"Transfer","Args":["ACC1001","ACC1002","250","Peer-to-Peer payment"]}'

sleep 2

echo ""
echo "=== 6. Querying Transaction Audit History for ACC1001 ==="
peer chaincode query -C bankingchannel -n banking -c '{"function":"GetAccountHistory","Args":["ACC1001"]}' | jq .
