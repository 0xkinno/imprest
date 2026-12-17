// PKGPATH: gno.land/r/test/z_relist_changes_cap
package z_relist_changes_cap

// Listing a supplier again changes its name and cap, and keeps one entry.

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
	imprest.AddSupplier(cross(cur), bisi, "Mama Bisi, peppers and onions", 350_000)
	println(imprest.SupplierListJSON(ngozi))
}

// Output:
// [{"addr":"g1wd6hqurvd9jhyttdv9kkzttzd9ekjh6l4a0ecm","name":"Mama Bisi, peppers and onions","cap":350000,"paid":0,"count":0}]
