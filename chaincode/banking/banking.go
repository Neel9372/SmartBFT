package main

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/hyperledger/fabric-contract-api-go/contractapi"
)

// SmartContract provides functions for managing banking accounts and transactions
type SmartContract struct {
	contractapi.Contract
}

// Account represents a bank account state stored in the ledger
type Account struct {
	ID        string  `json:"id"`
	Owner     string  `json:"owner"`
	Email     string  `json:"email"`
	Balance   float64 `json:"balance"`
	Status    string  `json:"status"` // ACTIVE, FROZEN, CLOSED
	CreatedAt string  `json:"createdAt"`
	UpdatedAt string  `json:"updatedAt"`
}

// HistoryRecord represents a historical change to an account
type HistoryRecord struct {
	TxID      string   `json:"txId"`
	Value     *Account `json:"value"`
	Timestamp string   `json:"timestamp"`
	IsDelete  bool     `json:"isDelete"`
}

// TransactionEvent is emitted on every successful banking operation
type TransactionEvent struct {
	TxID        string  `json:"txId"`
	Type        string  `json:"type"` // DEPOSIT, WITHDRAW, TRANSFER, CREATE
	FromAccount string  `json:"fromAccount"`
	ToAccount   string  `json:"toAccount"`
	Amount      float64 `json:"amount"`
	Timestamp   string  `json:"timestamp"`
	Description string  `json:"description"`
}

// Helper to retrieve deterministic transaction timestamp from proposal
func getTxTimestamp(ctx contractapi.TransactionContextInterface) (string, error) {
	txTimestamp, err := ctx.GetStub().GetTxTimestamp()
	if err != nil {
		return "", fmt.Errorf("failed to get transaction timestamp: %v", err)
	}
	return time.Unix(txTimestamp.Seconds, int64(txTimestamp.Nanos)).UTC().Format(time.RFC3339), nil
}

// InitLedger initializes the ledger with default demo banking accounts
func (s *SmartContract) InitLedger(ctx contractapi.TransactionContextInterface) error {
	ts, err := getTxTimestamp(ctx)
	if err != nil {
		ts = "2026-01-01T00:00:00Z"
	}
	accounts := []Account{
		{
			ID:        "ACC1001",
			Owner:     "Alice Johnson",
			Email:     "alice@example.com",
			Balance:   5000.00,
			Status:    "ACTIVE",
			CreatedAt: ts,
			UpdatedAt: ts,
		},
		{
			ID:        "ACC1002",
			Owner:     "Bob Smith",
			Email:     "bob@example.com",
			Balance:   3500.00,
			Status:    "ACTIVE",
			CreatedAt: ts,
			UpdatedAt: ts,
		},
		{
			ID:        "ACC1003",
			Owner:     "Charlie Brown",
			Email:     "charlie@example.com",
			Balance:   10000.00,
			Status:    "ACTIVE",
			CreatedAt: ts,
			UpdatedAt: ts,
		},
	}

	for _, account := range accounts {
		exists, err := s.AccountExists(ctx, account.ID)
		if err != nil {
			return fmt.Errorf("failed to check account %s: %v", account.ID, err)
		}
		if exists {
			continue
		}
		accountJSON, err := json.Marshal(account)
		if err != nil {
			return fmt.Errorf("failed to marshal demo account: %v", err)
		}

		err = ctx.GetStub().PutState(account.ID, accountJSON)
		if err != nil {
			return fmt.Errorf("failed to put demo account to world state: %v", err)
		}
	}

	return nil
}

// AccountExists returns true when account with given ID exists in world state
func (s *SmartContract) AccountExists(ctx contractapi.TransactionContextInterface, id string) (bool, error) {
	accountJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return false, fmt.Errorf("failed to read from world state: %v", err)
	}

	return accountJSON != nil, nil
}

// CreateAccount issues a new account to the world state with given details
func (s *SmartContract) CreateAccount(ctx contractapi.TransactionContextInterface, id string, owner string, email string, initialBalance float64) (*Account, error) {
	if initialBalance < 0 {
		return nil, fmt.Errorf("initial balance cannot be negative")
	}

	exists, err := s.AccountExists(ctx, id)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, fmt.Errorf("the account %s already exists", id)
	}

	now, err := getTxTimestamp(ctx)
	if err != nil {
		return nil, err
	}
	account := Account{
		ID:        id,
		Owner:     owner,
		Email:     email,
		Balance:   initialBalance,
		Status:    "ACTIVE",
		CreatedAt: now,
		UpdatedAt: now,
	}

	accountJSON, err := json.Marshal(account)
	if err != nil {
		return nil, err
	}

	err = ctx.GetStub().PutState(id, accountJSON)
	if err != nil {
		return nil, err
	}

	// Emit event
	event := TransactionEvent{
		TxID:        ctx.GetStub().GetTxID(),
		Type:        "CREATE",
		FromAccount: "",
		ToAccount:   id,
		Amount:      initialBalance,
		Timestamp:   now,
		Description: "Account creation",
	}
	eventJSON, _ := json.Marshal(event)
	ctx.GetStub().SetEvent("TransactionEvent", eventJSON)

	return &account, nil
}

// GetAccount returns the account stored in the world state with given id
func (s *SmartContract) GetAccount(ctx contractapi.TransactionContextInterface, id string) (*Account, error) {
	accountJSON, err := ctx.GetStub().GetState(id)
	if err != nil {
		return nil, fmt.Errorf("failed to read from world state: %v", err)
	}
	if accountJSON == nil {
		return nil, fmt.Errorf("the account %s does not exist", id)
	}

	var account Account
	err = json.Unmarshal(accountJSON, &account)
	if err != nil {
		return nil, err
	}

	return &account, nil
}

// GetBalance returns only the balance of the specified account
func (s *SmartContract) GetBalance(ctx contractapi.TransactionContextInterface, id string) (float64, error) {
	account, err := s.GetAccount(ctx, id)
	if err != nil {
		return 0, err
	}
	return account.Balance, nil
}

// Deposit adds funds to an existing account
func (s *SmartContract) Deposit(ctx contractapi.TransactionContextInterface, id string, amount float64, description string) (*Account, error) {
	if amount <= 0 {
		return nil, fmt.Errorf("deposit amount must be greater than zero")
	}

	account, err := s.GetAccount(ctx, id)
	if err != nil {
		return nil, err
	}

	if account.Status != "ACTIVE" {
		return nil, fmt.Errorf("account %s is not active (current status: %s)", id, account.Status)
	}

	now, err := getTxTimestamp(ctx)
	if err != nil {
		return nil, err
	}

	account.Balance += amount
	account.UpdatedAt = now

	accountJSON, err := json.Marshal(account)
	if err != nil {
		return nil, err
	}

	err = ctx.GetStub().PutState(id, accountJSON)
	if err != nil {
		return nil, err
	}

	// Emit event
	event := TransactionEvent{
		TxID:        ctx.GetStub().GetTxID(),
		Type:        "DEPOSIT",
		FromAccount: "",
		ToAccount:   id,
		Amount:      amount,
		Timestamp:   account.UpdatedAt,
		Description: description,
	}
	eventJSON, _ := json.Marshal(event)
	ctx.GetStub().SetEvent("TransactionEvent", eventJSON)

	return account, nil
}

// Withdraw deducts funds from an existing account, validating sufficient funds
func (s *SmartContract) Withdraw(ctx contractapi.TransactionContextInterface, id string, amount float64, description string) (*Account, error) {
	if amount <= 0 {
		return nil, fmt.Errorf("withdrawal amount must be greater than zero")
	}

	account, err := s.GetAccount(ctx, id)
	if err != nil {
		return nil, err
	}

	if account.Status != "ACTIVE" {
		return nil, fmt.Errorf("account %s is not active (current status: %s)", id, account.Status)
	}

	if account.Balance < amount {
		return nil, fmt.Errorf("insufficient balance: account has %.2f, attempted to withdraw %.2f", account.Balance, amount)
	}

	now, err := getTxTimestamp(ctx)
	if err != nil {
		return nil, err
	}

	account.Balance -= amount
	account.UpdatedAt = now

	accountJSON, err := json.Marshal(account)
	if err != nil {
		return nil, err
	}

	err = ctx.GetStub().PutState(id, accountJSON)
	if err != nil {
		return nil, err
	}

	// Emit event
	event := TransactionEvent{
		TxID:        ctx.GetStub().GetTxID(),
		Type:        "WITHDRAW",
		FromAccount: id,
		ToAccount:   "",
		Amount:      amount,
		Timestamp:   account.UpdatedAt,
		Description: description,
	}
	eventJSON, _ := json.Marshal(event)
	ctx.GetStub().SetEvent("TransactionEvent", eventJSON)

	return account, nil
}

// Transfer performs an atomic transfer of funds between two accounts
func (s *SmartContract) Transfer(ctx contractapi.TransactionContextInterface, fromId string, toId string, amount float64, description string) (*Account, error) {
	if fromId == toId {
		return nil, fmt.Errorf("sender and receiver accounts cannot be identical")
	}
	if amount <= 0 {
		return nil, fmt.Errorf("transfer amount must be greater than zero")
	}

	fromAccount, err := s.GetAccount(ctx, fromId)
	if err != nil {
		return nil, fmt.Errorf("sender verification failed: %v", err)
	}

	toAccount, err := s.GetAccount(ctx, toId)
	if err != nil {
		return nil, fmt.Errorf("receiver verification failed: %v", err)
	}

	if fromAccount.Status != "ACTIVE" {
		return nil, fmt.Errorf("sender account %s is not active", fromId)
	}
	if toAccount.Status != "ACTIVE" {
		return nil, fmt.Errorf("receiver account %s is not active", toId)
	}

	if fromAccount.Balance < amount {
		return nil, fmt.Errorf("insufficient funds for transfer: sender %s balance is %.2f, required %.2f", fromId, fromAccount.Balance, amount)
	}

	now, err := getTxTimestamp(ctx)
	if err != nil {
		return nil, err
	}
	fromAccount.Balance -= amount
	fromAccount.UpdatedAt = now

	toAccount.Balance += amount
	toAccount.UpdatedAt = now

	fromJSON, err := json.Marshal(fromAccount)
	if err != nil {
		return nil, err
	}
	toJSON, err := json.Marshal(toAccount)
	if err != nil {
		return nil, err
	}

	err = ctx.GetStub().PutState(fromId, fromJSON)
	if err != nil {
		return nil, fmt.Errorf("failed to update sender balance: %v", err)
	}

	err = ctx.GetStub().PutState(toId, toJSON)
	if err != nil {
		return nil, fmt.Errorf("failed to update receiver balance: %v", err)
	}

	// Emit event
	event := TransactionEvent{
		TxID:        ctx.GetStub().GetTxID(),
		Type:        "TRANSFER",
		FromAccount: fromId,
		ToAccount:   toId,
		Amount:      amount,
		Timestamp:   now,
		Description: description,
	}
	eventJSON, _ := json.Marshal(event)
	ctx.GetStub().SetEvent("TransactionEvent", eventJSON)

	return fromAccount, nil
}

// GetAccountHistory returns the historical audits of an account using GetHistoryForKey
func (s *SmartContract) GetAccountHistory(ctx contractapi.TransactionContextInterface, id string) ([]*HistoryRecord, error) {
	resultsIterator, err := ctx.GetStub().GetHistoryForKey(id)
	if err != nil {
		return nil, fmt.Errorf("failed to get history for key %s: %v", id, err)
	}
	defer resultsIterator.Close()

	var records []*HistoryRecord
	for resultsIterator.HasNext() {
		response, err := resultsIterator.Next()
		if err != nil {
			return nil, err
		}

		var account Account
		if len(response.Value) > 0 {
			err = json.Unmarshal(response.Value, &account)
			if err != nil {
				return nil, err
			}
		}

		record := HistoryRecord{
			TxID:      response.TxId,
			Timestamp: time.Unix(response.Timestamp.Seconds, int64(response.Timestamp.Nanos)).UTC().Format(time.RFC3339),
			IsDelete:  response.IsDelete,
			Value:     &account,
		}
		records = append(records, &record)
	}

	return records, nil
}

// GetAllAccounts returns all accounts found in world state
func (s *SmartContract) GetAllAccounts(ctx contractapi.TransactionContextInterface) ([]*Account, error) {
	resultsIterator, err := ctx.GetStub().GetStateByRange("", "")
	if err != nil {
		return nil, err
	}
	defer resultsIterator.Close()

	var accounts []*Account
	for resultsIterator.HasNext() {
		queryResponse, err := resultsIterator.Next()
		if err != nil {
			return nil, err
		}

		var account Account
		err = json.Unmarshal(queryResponse.Value, &account)
		if err != nil {
			continue // skip non-account keys if any
		}
		if account.ID != "" && account.Owner != "" {
			accounts = append(accounts, &account)
		}
	}

	return accounts, nil
}

func main() {
	chaincode, err := contractapi.NewChaincode(&SmartContract{})
	if err != nil {
		fmt.Printf("Error creating banking chaincode: %v\n", err)
		return
	}

	if err := chaincode.Start(); err != nil {
		fmt.Printf("Error starting banking chaincode: %v\n", err)
	}
}
