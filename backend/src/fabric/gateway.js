import * as grpc from '@grpc/grpc-js';
import { connect, signers } from '@hyperledger/fabric-gateway';
import * as crypto from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const channelName = process.env.CHANNEL_NAME || 'bankingchannel';
const chaincodeName = process.env.CHAINCODE_NAME || 'banking';
const mspId = process.env.MSP_ID || 'Org1MSP';

const cryptoPath = path.resolve(__dirname, '../../../network/organizations/peerOrganizations/org1.example.com');
const keyDirectoryPath = path.resolve(cryptoPath, 'users/Admin@org1.example.com/msp/keystore');
const certDirectoryPath = path.resolve(cryptoPath, 'users/Admin@org1.example.com/msp/signcerts');
const tlsCertPath = path.resolve(cryptoPath, 'peers/peer0.org1.example.com/tls/ca.crt');
const peerEndpoint = process.env.PEER_ENDPOINT || 'localhost:7051';
const peerHostAlias = process.env.PEER_HOST_ALIAS || 'peer0.org1.example.com';

let gatewayConnection = null;
let network = null;
let contract = null;

async function newGrpcConnection() {
  const tlsRootCert = await fs.readFile(tlsCertPath);
  const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
  return new grpc.Client(peerEndpoint, tlsCredentials, {
    'grpc.ssl_target_name_override': peerHostAlias,
  });
}

async function newIdentity() {
  const certFiles = await fs.readdir(certDirectoryPath);
  const certPath = path.resolve(certDirectoryPath, certFiles[0]);
  const credentials = await fs.readFile(certPath);
  return { mspId, credentials };
}

async function newSigner() {
  const keyFiles = await fs.readdir(keyDirectoryPath);
  const keyPath = path.resolve(keyDirectoryPath, keyFiles[0]);
  const privateKeyPem = await fs.readFile(keyPath);
  const privateKey = crypto.createPrivateKey(privateKeyPem);
  return signers.newPrivateKeySigner(privateKey);
}

export async function getContract() {
  if (contract) {
    return contract;
  }

  try {
    const client = await newGrpcConnection();
    const identity = await newIdentity();
    const signer = await newSigner();

    gatewayConnection = connect({
      client,
      identity,
      signer,
      evaluateOptions: () => ({ deadline: Date.now() + 5000 }), // 5 seconds
      endorseOptions: () => ({ deadline: Date.now() + 15000 }), // 15 seconds
      submitOptions: () => ({ deadline: Date.now() + 15000 }),  // 15 seconds
      commitStatusOptions: () => ({ deadline: Date.now() + 30000 }), // 30 seconds
    });

    network = gatewayConnection.getNetwork(channelName);
    contract = network.getContract(chaincodeName);
    console.log(`[Fabric Gateway] Connected to channel '${channelName}' and chaincode '${chaincodeName}'`);
    return contract;
  } catch (error) {
    console.error('[Fabric Gateway] Connection Error:', error);
    throw error;
  }
}

// 1. Evaluate Query (Read-only, high performance)
export async function evaluateTransaction(functionName, ...args) {
  const contractInstance = await getContract();
  const utf8Decoder = new TextDecoder();
  const resultBytes = await contractInstance.evaluateTransaction(functionName, ...args);
  const resultString = utf8Decoder.decode(resultBytes);
  return resultString ? JSON.parse(resultString) : null;
}

// 2. Submit Transaction (Writes to ledger, goes through BFT Orderer & Endorsement)
export async function submitTransaction(functionName, ...args) {
  const contractInstance = await getContract();
  const utf8Decoder = new TextDecoder();
  const resultBytes = await contractInstance.submitTransaction(functionName, ...args);
  const resultString = utf8Decoder.decode(resultBytes);
  return resultString ? JSON.parse(resultString) : null;
}
