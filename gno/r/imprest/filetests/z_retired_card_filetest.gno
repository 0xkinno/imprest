// PKGPATH: gno.land/r/test/z_retired_card
package z_retired_card

// A retired card stays in the book's record, marked retired.

import (
	"chain/runtime"
	"testing"

	"gno.land/p/nt/testutils/v0"
	imprest "gno.land/r/g1imprestdeployer000000000000000000000000/imprest"
)

var (
	ngozi    = testutils.TestAddress("ngozi")
	stranger = testutils.TestAddress("stranger")
	tunde    = testutils.TestAddress("card-tunde")
	bisi     = testutils.TestAddress("supplier-mama-bisi")
	gasman   = testutils.TestAddress("supplier-gas")
)

// as is used as testing.SetRealm(as(a)): SetRealm applies to the frame
// that calls it, so it sits right before each call.
func as(a address) runtime.Realm {
	return testing.NewUserRealm(a)
}

// setup is the mainnet setup in miniature: a book, one listed supplier with
// a cap of 0.2 GNOT, one card.
func setup(cur realm) {
	testing.SetRealm(as(ngozi))
	imprest.OpenBook(cross(cur), "Ngozi Catering")
	testing.SetRealm(as(ngozi))
	imprest.AddSupplier(cross(cur), bisi, "Mama Bisi, peppers", 200_000)
	testing.SetRealm(as(ngozi))
	imprest.RegisterCard(cross(cur), tunde, "Tunde, market runs")
}

func main(cur realm) {
	setup(cur)
	testing.SetRealm(as(ngozi))
	imprest.RetireCard(cross(cur), tunde)
	println(imprest.CardJSON(ngozi, tunde))
}

// Output:
// {"book":"Ngozi Catering","owner":"g1denk77nfta047h6lta047h6lta047h6lfandt2","card":{"addr":"g1vdshyepdw36kuer9ta047h6lta047h6l6lyhj9","label":"Tunde, market runs","retired":true,"paid":0,"count":0,"issued":123},"recent":[],"requests":[]}
