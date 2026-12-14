// Offline check of the card signer against the chain's own Go code.
//
// Run from a gno checkout (v1.8.1):
//   mkdir -p gno.land/cmd/checksigner && cp main.go gno.land/cmd/checksigner/
//   node make.mts | go run ./gno.land/cmd/checksigner
//
// It decodes the transaction the browser signer built, rebuilds the sign
// bytes with tm2's own std.Tx.GetSignBytes for the session account's number
// and sequence, and verifies the signature with the card's public key.
package main

import (
	"encoding/base64"
	"encoding/json"
	"fmt"
	"os"

	"github.com/gnolang/gno/gno.land/pkg/sdk/vm"
	"github.com/gnolang/gno/tm2/pkg/amino"
	"github.com/gnolang/gno/tm2/pkg/std"
)

var _ = vm.MsgCall{}

func main() {
	var in struct {
		Tx   string `json:"tx"`
		Card string `json:"card"`
	}
	if err := json.NewDecoder(os.Stdin).Decode(&in); err != nil {
		panic(err)
	}
	raw, err := base64.StdEncoding.DecodeString(in.Tx)
	if err != nil {
		panic(err)
	}
	var tx std.Tx
	if err := amino.Unmarshal(raw, &tx); err != nil {
		panic(err)
	}
	sig := tx.Signatures[0]
	sb, err := tx.GetSignBytes("onyx-1", 4217, 3)
	if err != nil {
		panic(err)
	}
	fmt.Printf("msg:          %s\n", amino.MustMarshalJSON(tx.Msgs[0]))
	fmt.Printf("fee:          %v\n", tx.Fee)
	fmt.Printf("session_addr: %s (want %s)\n", sig.SessionAddr, in.Card)
	fmt.Printf("pubkey addr:  %s\n", sig.PubKey.Address())
	ok := sig.PubKey.VerifyBytes(sb, sig.Signature)
	fmt.Printf("signature verifies with session account 4217/3: %v\n", ok)
	bad, _ := tx.GetSignBytes("onyx-1", 4217, 4)
	fmt.Printf("same signature with sequence 4 (replay):      %v\n", sig.PubKey.VerifyBytes(bad, sig.Signature))
	if !ok || sig.SessionAddr.String() != in.Card || sig.PubKey.Address().String() != in.Card {
		os.Exit(1)
	}
}
