// PKGPATH: gno.land/r/test/z_render_book
package z_render_book

// The book page gnoweb shows, from the same state.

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
	println(imprest.Render("book/" + ngozi.String()))
}

// Output:
// # Ngozi Catering
//
// Owner `g1denk77nfta047h6lta047h6lta047h6lfandt2` · 0 payments · 0 GNOT paid · [today's sheet](/r/test/z_render_book:book/g1denk77nfta047h6lta047h6lta047h6lfandt2/day/2009-02-13) · [requests](/r/test/z_render_book:requests/g1denk77nfta047h6lta047h6lta047h6lfandt2)
//
// ## Suppliers
//
// | Supplier | Address | Cap per payment | Paid | Payments | Owner |
// |---|---|---|---|---|---|
// | Mama Bisi, peppers | `g1wd6hqu…0ecm` | 0.2 GNOT | 0 GNOT | 0 | [remove]($help&func=RemoveSupplier&addr=g1wd6hqurvd9jhyttdv9kkzttzd9ekjh6l4a0ecm) |
//
// ## Cards
//
// | Card | Holder | State | Paid | Payments | Owner |
// |---|---|---|---|---|---|
// | [g1vdshye…yhj9](/r/test/z_render_book:card/g1denk77nfta047h6lta047h6lta047h6lfandt2/g1vdshyepdw36kuer9ta047h6lta047h6l6lyhj9) | Tunde, market runs | active | 0 GNOT | 0 | [retire]($help&func=RetireCard&cardAddr=g1vdshyepdw36kuer9ta047h6lta047h6l6lyhj9) |
//
// **Owner tools:** [list a supplier]($help&func=AddSupplier&addr=&name=&capUgnot=) · cards are issued from the Imprest website, because a card is a session key that the owner's wallet creates and registers in one transaction.
//
// ## Payments
//
// None yet.
