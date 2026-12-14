// Builds a signed Pay call with the card signer and prints it for the Go check.
import { keyFromPrivate, signCall } from "../../web/lib/card/sign";

const priv = new Uint8Array(32).map((_, i) => i + 1);
const card = await keyFromPrivate(priv);
const tx = await signCall({
  chainId: "onyx-1",
  owner: "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5",
  card,
  accountNumber: "4217",
  sequence: "3",
  pkgPath: "gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/imprest",
  func: "Pay",
  args: ["g1us8428u2a5satrlxzagqqa5m6vmuze025anjlj", "250000", "tomatoes, 2 baskets", ""],
  sendUgnot: 250000,
  gasWanted: 5000000,
  feeUgnot: 5000,
  memo: "",
});
console.log(JSON.stringify({ tx: Buffer.from(tx).toString("base64"), card: card.address }));
