// PKGPATH: gno.land/r/test/z_mainnet_setup_replay
package z_mainnet_setup_replay

// The first mainnet book, replayed: the same owner, names, supplier, cap and
// card as transaction 918d975b on gnoland-1 (block 2,342,304). The test runner
// reports the realm storage this adds; it matches the 10,642 bytes the chain
// charged for that transaction, so the deposit is known before anyone signs.

import (
	"chain/runtime"
	"testing"

	imprest "gno.land/r/g1imprestdeployer000000000000000000000000/imprest"
)

const (
	owner    address = "g1t2tz2fpa4xkmssp9ejdls095x539t0mzy5tmmu"
	supplier address = "g1xpqv5yyltxkwm54jdhudrts5jc8spluuxd5k2f"
	card     address = "g1mnux047clqxsdf26f6uz3uqf8enw76wxpxn2am"
)

func as(a address) runtime.Realm {
	return testing.NewUserRealm(a)
}

func main(cur realm) {
	testing.SetRealm(as(owner))
	imprest.OpenBook(cross(cur), "Kinnoski's Kitchen")
	testing.SetRealm(as(owner))
	imprest.AddSupplier(cross(cur), supplier, "Mama Bisi, peppers", 200_000)
	testing.SetRealm(as(owner))
	imprest.RegisterCard(cross(cur), card, "Tunde, market runs")
	println(imprest.TotalsJSON())
}

// Output:
// {"books":1,"cards":1,"payments":0,"paid":0}
