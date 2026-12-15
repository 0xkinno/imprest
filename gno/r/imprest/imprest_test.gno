package imprest

import (
	"chain"
	"chain/banker"
	"chain/runtime"
	"strings"
	"testing"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
	"gno.land/p/nt/urequire/v0"
)

var (
	ngozi    = testutils.TestAddress("ngozi")
	kemi     = testutils.TestAddress("kemi")
	cardT    = testutils.TestAddress("card-tunde")
	cardA    = testutils.TestAddress("card-amaka")
	mamaT    = testutils.TestAddress("supplier-mama-titi")
	pepper   = testutils.TestAddress("supplier-pepper")
	gasman   = testutils.TestAddress("supplier-gas")
	stranger = testutils.TestAddress("stranger")
)

// pkgPath must match gnomod.toml. Crossing calls run in the realm's own
// frame, so attached coins for them are issued to the package address.
const pkgPath = "gno.land/r/g1imprestdeployer000000000000000000000000/imprest"

const receipt = "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"

// as prepares a direct call from a's master key. testing.SetRealm must be
// called in the frame that makes the call, so callers write
// testing.SetRealm(as(a)).
func as(a address) runtime.Realm {
	testing.SetOriginCaller(a)
	testing.SetOriginSend(chain.Coins{})
	return testing.NewUserRealm(a)
}

func sending(a address, ugnot int64) runtime.Realm {
	testing.SetOriginCaller(a)
	testing.SetOriginSend(chain.Coins{{"ugnot", ugnot}})
	return testing.NewUserRealm(a)
}

// fund puts the attached coins where the chain would have put them: at the
// realm's address, before the call runs.
func fund(cur realm, ugnot int64) {
	testing.IssueCoins(cur.Address(), chain.Coins{{"ugnot", ugnot}})
}

// fundRealm does the same for a crossing call, which runs in the realm's
// own frame.
func fundRealm(ugnot int64) {
	testing.IssueCoins(chain.PackageAddress(pkgPath), chain.Coins{{"ugnot", ugnot}})
}

func balance(a address) int64 {
	return banker.NewReadonlyBanker().GetCoin(a, "ugnot")
}

// setup opens a book for ngozi with two suppliers and two cards.
func setup(cur realm, t *testing.T) *Book {
	books = avl0()
	totalPaid, totalCount, totalCards = 0, 0, 0
	testing.SetRealm(as(ngozi))
	OpenBook(cross(cur), "Ngozi Catering")
	testing.SetRealm(as(ngozi))
	AddSupplier(cross(cur), mamaT, "Mama Titi, tomatoes", 3_000_000)
	testing.SetRealm(as(ngozi))
	AddSupplier(cross(cur), pepper, "Pepper stall", 1_000_000)
	testing.SetRealm(as(ngozi))
	RegisterCard(cross(cur), cardT, "Tunde, market runs")
	testing.SetRealm(as(ngozi))
	RegisterCard(cross(cur), cardA, "Amaka, kitchen")
	return bookOf(ngozi)
}

func TestOpenBook(cur realm, t *testing.T) {
	b := setup(cur, t)
	uassert.Equal(t, "Ngozi Catering", b.Name)
	uassert.Equal(t, 2, b.Suppliers.Size())
	uassert.Equal(t, 2, b.Cards.Size())

	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrBookExists.Error(), func() { OpenBook(cross(cur), "Again") })
	testing.SetRealm(as(kemi))
	uassert.AbortsWithMessage(t, cur, ErrBadName.Error(), func() { OpenBook(cross(cur), "   ") })
	testing.SetRealm(as(kemi))
	uassert.AbortsWithMessage(t, cur, ErrBadName.Error(), func() { OpenBook(cross(cur), strings.Repeat("x", 49)) })
}

func TestOwnerRefusals(cur realm, t *testing.T) {
	setup(cur, t)
	testing.SetRealm(as(stranger))
	uassert.AbortsWithMessage(t, cur, ErrNoBook.Error(), func() { AddSupplier(cross(cur), gasman, "Gas", 1) })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrBadAmount.Error(), func() { AddSupplier(cross(cur), gasman, "Gas", 0) })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrBadAddress.Error(), func() { AddSupplier(cross(cur), address("g1nope"), "Gas", 5) })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrCardExists.Error(), func() { RegisterCard(cross(cur), cardT, "Again") })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrBadAddress.Error(), func() { RegisterCard(cross(cur), ngozi, "Myself") })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrUnknownCard.Error(), func() { RetireCard(cross(cur), stranger) })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrUnlistedSupplier.Error(), func() { RemoveSupplier(cross(cur), gasman) })
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrNoRequest.Error(), func() { Decline(cross(cur), 7) })
}

// A master key is not a card: the card actions refuse it.
func TestOwnerKeyIsNotACard(cur realm, t *testing.T) {
	setup(cur, t)
	testing.SetRealm(sending(ngozi, 500_000))
	uassert.AbortsWithMessage(t, cur, ErrNotACard.Error(), func() {
		Pay(cross(cur), mamaT, 500_000, "tomatoes", "")
	})
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrNotACard.Error(), func() {
		Ask(cross(cur), gasman, "Gas", 500_000, "refill")
	})
}

// Calls that come through another realm are refused, owner or card.
func TestNotDirect(cur realm, t *testing.T) {
	setup(cur, t)
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/someone/middleman"))
	uassert.AbortsWithMessage(t, cur, ErrNotDirect.Error(), func() { AddSupplier(cross(cur), gasman, "Gas", 5) })
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/someone/middleman"))
	uassert.AbortsWithMessage(t, cur, ErrNotDirect.Error(), func() { Pay(cross(cur), mamaT, 5, "tomatoes", "") })
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/someone/middleman"))
	uassert.AbortsWithMessage(t, cur, ErrNotDirect.Error(), func() { OpenBook(cross(cur), "Proxy book") })
}

func TestPayRefusals(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	cases := []struct {
		name     string
		supplier address
		amount   int64
		send     int64
		purpose  string
		receipt  string
		want     error
	}{
		{"unlisted supplier", gasman, 100, 100, "gas refill", "", ErrUnlistedSupplier},
		{"over cap", pepper, 1_000_001, 1_000_001, "peppers", "", ErrOverCap},
		{"no purpose", mamaT, 100, 100, "  ", "", ErrNoPurpose},
		{"purpose too long", mamaT, 100, 100, strings.Repeat("p", 81), "", ErrNoPurpose},
		{"short receipt", mamaT, 100, 100, "tomatoes", "abc", ErrBadReceipt},
		{"receipt not hex", mamaT, 100, 100, "tomatoes", strings.Repeat("z", 64), ErrBadReceipt},
		{"send below amount", mamaT, 100, 99, "tomatoes", "", ErrSendMismatch},
		{"send above amount", mamaT, 100, 101, "tomatoes", "", ErrSendMismatch},
		{"zero amount", mamaT, 0, 0, "tomatoes", "", ErrBadAmount},
	}
	for _, tc := range cases {
		testing.SetOriginSend(chain.Coins{{"ugnot", tc.send}})
		uassert.PanicsWithMessage(t, cur, tc.want.Error(), func() {
			pay(cur, b, c, tc.supplier, tc.amount, tc.purpose, tc.receipt)
		}, tc.name)
	}
	uassert.Equal(t, 0, b.NextPay, "a refused payment records nothing")
}

func TestRetiredAndUnknownCards(cur realm, t *testing.T) {
	b := setup(cur, t)
	testing.SetRealm(as(ngozi))
	RetireCard(cross(cur), cardA)
	uassert.PanicsWithMessage(t, cur, ErrRetiredCard.Error(), func() { activeCard(b, cardA) })
	uassert.PanicsWithMessage(t, cur, ErrUnknownCard.Error(), func() { activeCard(b, stranger) })
}

func TestPayMovesMoneyThrough(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	realmAddr := cur.Address()
	before := balance(mamaT)
	realmBefore := balance(realmAddr)

	testing.SetOriginSend(chain.Coins{{"ugnot", 2_500_000}})
	fund(cur, 2_500_000)
	pay(cur, b, c, mamaT, 2_500_000, "Tomatoes, two baskets", strings.ToUpper(receipt))

	uassert.Equal(t, before+2_500_000, balance(mamaT), "supplier is paid in the same call")
	uassert.Equal(t, realmBefore, balance(realmAddr), "the realm keeps nothing")
	uassert.Equal(t, 1, b.NextPay)
	p := paymentAt(b, 1)
	uassert.Equal(t, receipt, p.Receipt, "fingerprint stored in lowercase")
	uassert.Equal(t, int64(2_500_000), c.Paid)
	uassert.Equal(t, int64(2_500_000), b.Suppliers.Get(mamaT.String()).(*Supplier).Paid)
}

// Coins sent to the realm outside a payment must not count as a payment and
// must not upset the payout check.
func TestStrayTransferIsIgnored(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	fund(cur, 1) // someone sends 1 ugnot to the realm directly
	testing.SetOriginSend(chain.Coins{})
	uassert.PanicsWithMessage(t, cur, ErrSendMismatch.Error(), func() {
		pay(cur, b, c, pepper, 1, "one pepper", "")
	})
	testing.SetOriginSend(chain.Coins{{"ugnot", 400_000}})
	fund(cur, 400_000)
	urequire.NotPanics(t, cur, func() { pay(cur, b, c, pepper, 400_000, "Scotch bonnets", "") })
}

func TestAskApproveDecline(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)

	uassert.PanicsWithMessage(t, cur, ErrNoPurpose.Error(), func() { ask(b, c, gasman, "Gas depot", 100, "") })
	ask(b, c, gasman, "Gas depot", 4_000_000, "Cooking gas, 12kg refill")
	ask(b, c, pepper, "Pepper stall", 2_000_000, "Big order for the wedding")
	uassert.Equal(t, 2, b.OpenReqs)

	// Owner must attach exactly the requested amount.
	testing.SetRealm(sending(ngozi, 3_999_999))
	uassert.AbortsWithMessage(t, cur, ErrSendMismatch.Error(), func() { Approve(cross(cur), 1, true, 5_000_000) })

	before := balance(gasman)
	testing.SetRealm(sending(ngozi, 4_000_000))
	fundRealm(4_000_000)
	Approve(cross(cur), 1, true, 5_000_000)
	uassert.Equal(t, before+4_000_000, balance(gasman))
	s := b.Suppliers.Get(gasman.String()).(*Supplier)
	uassert.Equal(t, int64(5_000_000), s.Cap, "approving can also list the supplier")
	uassert.Equal(t, int64(4_000_000), s.Paid)
	p := paymentAt(b, 1)
	uassert.True(t, p.ViaOwner)
	uassert.Equal(t, 1, p.ReqID)

	testing.SetRealm(as(ngozi))
	Decline(cross(cur), 2)
	uassert.Equal(t, 0, b.OpenReqs)
	testing.SetRealm(sending(ngozi, 2_000_000))
	uassert.AbortsWithMessage(t, cur, ErrNoRequest.Error(), func() { Approve(cross(cur), 2, false, 0) })
	testing.SetRealm(sending(ngozi, 4_000_000))
	uassert.AbortsWithMessage(t, cur, ErrNoRequest.Error(), func() { Approve(cross(cur), 1, false, 0) })

	// Now the card may pay the gas depot itself, up to the new cap.
	testing.SetOriginSend(chain.Coins{{"ugnot", 1_000_000}})
	fund(cur, 1_000_000)
	urequire.NotPanics(t, cur, func() { pay(cur, b, c, gasman, 1_000_000, "Top-up", "") })
}

// A whole day: three card payments, one approved request and one declined.
func TestFullDay(cur realm, t *testing.T) {
	b := setup(cur, t)
	tunde := activeCard(b, cardT)
	amaka := activeCard(b, cardA)

	payNow := func(c *Card, s address, amt int64, what string) {
		testing.SetOriginSend(chain.Coins{{"ugnot", amt}})
		fund(cur, amt)
		pay(cur, b, c, s, amt, what, receipt)
	}
	payNow(tunde, mamaT, 2_000_000, "Tomatoes for jollof")
	payNow(tunde, pepper, 600_000, "Scotch bonnets")
	payNow(amaka, mamaT, 900_000, "Onions")
	ask(b, tunde, gasman, "Gas depot", 4_000_000, "Gas refill")
	ask(b, amaka, gasman, "Gas depot", 9_000_000, "Second cylinder")
	testing.SetRealm(sending(ngozi, 4_000_000))
	fundRealm(4_000_000)
	Approve(cross(cur), 1, false, 0)
	testing.SetRealm(as(ngozi))
	Decline(cross(cur), 2)

	uassert.Equal(t, 4, b.NextPay)
	uassert.Equal(t, int64(7_500_000), b.Paid)
	uassert.Equal(t, 4, totalCount)

	day := today()
	sheet := DaySheetJSON(ngozi, day)
	uassert.True(t, strings.Count(sheet, `"seq":`) == 4, sheet)
	uassert.True(t, strings.Contains(BookJSON(ngozi), `"payments":4`))
	uassert.True(t, strings.Contains(CardJSON(ngozi, cardT), `"Tomatoes for jollof"`))
	uassert.True(t, strings.Contains(RequestsJSON(ngozi), `"status":"declined"`))
	uassert.Equal(t, `{"books":1,"cards":2,"payments":4,"paid":7500000}`, TotalsJSON())

	home := Render("")
	uassert.True(t, strings.Contains(home, "Ngozi Catering"), home)
	daySheet := Render("book/" + ngozi.String() + "/day/" + day)
	uassert.True(t, strings.Contains(daySheet, "4 payments · 7.5 GNOT spent"), daySheet)
	uassert.True(t, strings.Contains(Render("card/"+ngozi.String()+"/"+cardT.String()), "Tunde, market runs"))
	uassert.True(t, strings.Contains(Render("requests/"+ngozi.String()), "declined"))
	uassert.True(t, strings.Contains(Render("rules"), ErrOverCap.Error()))
	uassert.True(t, strings.Contains(Render("nowhere"), "Not found"))
}

func TestJSONAndMarkdownEscaping(cur realm, t *testing.T) {
	b := setup(cur, t)
	testing.SetRealm(as(ngozi))
	AddSupplier(cross(cur), gasman, `Gas "Best" | [link](x)`, 10)
	uassert.True(t, strings.Contains(SupplierListJSON(ngozi), `Gas \"Best\" | [link](x)`))
	uassert.True(t, strings.Contains(Render("book/"+ngozi.String()), `Gas "Best" \| \[link\]\(x\)`))
	uassert.Equal(t, "null", BookJSON(stranger))
	_ = b
}

// The gnoweb pages carry ready-to-sign owner actions with their arguments
// and, for an approval, the exact amount to attach.
func TestRenderActionLinks(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	ask(b, c, gasman, "Gas depot", 4_000_000, "Gas refill")

	home := Render("")
	uassert.True(t, strings.Contains(home, "$help&func=OpenBook&name="), home)
	book := Render("book/" + ngozi.String())
	uassert.True(t, strings.Contains(book, "$help&func=RemoveSupplier&addr="+mamaT.String()), book)
	uassert.True(t, strings.Contains(book, "$help&func=RetireCard&cardAddr="+cardT.String()), book)
	uassert.True(t, strings.Contains(book, "$help&func=AddSupplier&addr=&name=&capUgnot="), book)
	reqs := Render("requests/" + ngozi.String())
	uassert.True(t, strings.Contains(reqs, "$help&func=Approve&id=1&listSupplier=false&capUgnot=0&.send=4000000ugnot"), reqs)
	uassert.True(t, strings.Contains(reqs, "$help&func=Approve&id=1&listSupplier=true&capUgnot=4000000&.send=4000000ugnot"), reqs)
	uassert.True(t, strings.Contains(reqs, "$help&func=Decline&id=1)"), reqs)

	testing.SetRealm(as(ngozi))
	RetireCard(cross(cur), cardT)
	uassert.False(t, strings.Contains(Render("book/"+ngozi.String()), "func=RetireCard&cardAddr="+cardT.String()), "a retired card offers no retire link")
}

// Taking a supplier off the list stops card payments to it; history stays.
func TestRemoveSupplierStopsPayments(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	testing.SetOriginSend(chain.Coins{{"ugnot", 300_000}})
	fund(cur, 300_000)
	pay(cur, b, c, pepper, 300_000, "Peppers", "")

	testing.SetRealm(as(ngozi))
	RemoveSupplier(cross(cur), pepper)
	testing.SetOriginSend(chain.Coins{{"ugnot", 300_000}})
	uassert.PanicsWithMessage(t, cur, ErrUnlistedSupplier.Error(), func() { pay(cur, b, c, pepper, 300_000, "Peppers", "") })
	uassert.Equal(t, 1, b.NextPay, "the earlier payment stays in the book")
	uassert.True(t, strings.Contains(Render("book/"+ngozi.String()), "Peppers"))
}

// Listing a supplier again changes its name and cap instead of adding a row.
func TestRelistChangesCap(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	testing.SetRealm(as(ngozi))
	AddSupplier(cross(cur), pepper, "Pepper stall, Mile 12", 200_000)
	uassert.Equal(t, 2, b.Suppliers.Size())
	testing.SetOriginSend(chain.Coins{{"ugnot", 300_000}})
	uassert.PanicsWithMessage(t, cur, ErrOverCap.Error(), func() { pay(cur, b, c, pepper, 300_000, "Peppers", "") })
	uassert.True(t, strings.Contains(SupplierListJSON(ngozi), "Mile 12"))
}

// A book holds at most maxSuppliers suppliers and maxCards cards.
func TestBookLimits(cur realm, t *testing.T) {
	b := setup(cur, t)
	for i := b.Suppliers.Size(); i < maxSuppliers; i++ {
		testing.SetRealm(as(ngozi))
		AddSupplier(cross(cur), testutils.TestAddress("s"+itoa(i)), "Stall "+itoa(i), 1_000)
	}
	testing.SetRealm(as(ngozi))
	uassert.AbortsWithMessage(t, cur, ErrBookFull.Error(), func() { AddSupplier(cross(cur), gasman, "One too many", 1_000) })
	testing.SetRealm(as(ngozi))
	AddSupplier(cross(cur), mamaT, "Mama Titi", 2_000_000) // an existing one can still change
	uassert.Equal(t, maxSuppliers, b.Suppliers.Size())
}

// Payments page twenty at a time, newest first.
func TestPaymentPages(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	for i := 0; i < pageSize+3; i++ {
		testing.SetOriginSend(chain.Coins{{"ugnot", 1_000}})
		fund(cur, 1_000)
		pay(cur, b, c, pepper, 1_000, "Pepper "+itoa(i+1), "")
	}
	first := Render("book/" + ngozi.String())
	uassert.True(t, strings.Contains(first, "Page 1 of 2"), first)
	uassert.True(t, strings.Contains(first, "Pepper 23"), "newest first")
	uassert.False(t, strings.Contains(first, "| Pepper 1 |"), "oldest is on page two")
	second := Render("book/" + ngozi.String() + "/page/2")
	uassert.True(t, strings.Contains(second, "Pepper 1 "), second)
	uassert.True(t, strings.Contains(Render("book/"+ngozi.String()+"/page/zero"), "Page 1 of 2"))
}

// Lines live in ledger pages of rowsPerPage values. Reads across page edges
// see every line once, in order, and the day index points at the first.
func TestLedgerPages(cur realm, t *testing.T) {
	b := setup(cur, t)
	c := activeCard(b, cardT)
	n := 2*rowsPerPage + 5
	for i := 0; i < n; i++ {
		testing.SetOriginSend(chain.Coins{{"ugnot", 1_000}})
		fund(cur, 1_000)
		pay(cur, b, c, pepper, 1_000, "Line "+itoa(i+1), "")
	}
	uassert.Equal(t, 3, b.Ledger.Size())
	for s := 1; s <= n; s++ {
		p := paymentAt(b, s)
		urequire.True(t, p != nil, "line "+itoa(s))
		uassert.Equal(t, s, p.Seq)
		uassert.Equal(t, "Line "+itoa(s), p.Purpose)
	}
	uassert.True(t, paymentAt(b, 0) == nil)
	uassert.True(t, paymentAt(b, n+1) == nil)
	uassert.Equal(t, 1, b.Days.Size())
	day := paymentAt(b, 1).Day
	sheet := DaySheetJSON(ngozi, day)
	uassert.Equal(t, n, strings.Count(sheet, `"seq":`))
	uassert.True(t, strings.Index(sheet, `"Line 1"`) < strings.Index(sheet, `"Line 37"`), "in order")
	seen := 0
	newestFirst(b, b.NextPay, func(p *Payment) bool {
		uassert.Equal(t, n-seen, p.Seq)
		seen++
		return false
	})
	uassert.Equal(t, n, seen)
}

// Pages for an unknown book or card say so instead of failing.
func TestUnknownPages(cur realm, t *testing.T) {
	setup(cur, t)
	uassert.True(t, strings.Contains(Render("book/"+stranger.String()), "No book"))
	uassert.True(t, strings.Contains(Render("card/"+ngozi.String()+"/"+stranger.String()), "No such card"))
	uassert.True(t, strings.Contains(Render("book/"+ngozi.String()+"/day/2026-01-01"), "Nothing paid on this day"))
	uassert.True(t, strings.Contains(Render("requests/"+ngozi.String()), "No requests yet"))
}

func TestGnotFormat(t *testing.T) {
	uassert.Equal(t, "0 GNOT", gnot(0))
	uassert.Equal(t, "1 GNOT", gnot(1_000_000))
	uassert.Equal(t, "0.000001 GNOT", gnot(1))
	uassert.Equal(t, "2.5 GNOT", gnot(2_500_000))
}

func avl0() avl.Tree { return avl.Tree{} }
