// Signs a realm call as a session (the card). Pure: no browser APIs, so the
// same code runs in the staff phone and in the offline check against the
// chain's own Go verifier (scripts/check-signer).
//
// The chain verifies a session signature with the SESSION account's own
// account number and sequence (tm2 ante.go), over the same sorted amino JSON
// sign document as any other transaction. session_addr is not part of the
// signed bytes; it tells the chain which session account to load.

import { Buffer } from "buffer";
if (typeof globalThis.Buffer === "undefined") (globalThis as { Buffer?: unknown }).Buffer = Buffer;

import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { encodeSecp256k1Pubkey, pubkeyToAddress } from "@cosmjs/amino";
import { Tx, PubKeySecp256k1, Secp256k1PubKeyType, sortedJsonStringify, encodeCharacterSet } from "@gnolang/tm2-js-client";
import { MsgCall, decodeTxMessages } from "@gnolang/gno-js-client";

export type CardKey = { priv: Uint8Array; pub33: Uint8Array; address: string };

export async function keyFromPrivate(priv: Uint8Array): Promise<CardKey> {
  const kp = await Secp256k1.makeKeypair(priv);
  const pub33 = Secp256k1.compressPubkey(kp.pubkey);
  const address = pubkeyToAddress(encodeSecp256k1Pubkey(pub33), "g");
  return { priv, pub33, address };
}

export function addressOfPub(pub33: Uint8Array): string {
  return pubkeyToAddress(encodeSecp256k1Pubkey(pub33), "g");
}

export type CallSpec = {
  chainId: string;
  owner: string; // the master account: the call runs as this address
  card: CardKey;
  accountNumber: string; // of the session account
  sequence: string; // of the session account
  pkgPath: string;
  func: string;
  args: string[];
  sendUgnot: number;
  gasWanted: number;
  feeUgnot: number;
  memo?: string;
};

export function buildUnsigned(s: CallSpec) {
  const msg = MsgCall.create({
    caller: s.owner,
    send: s.sendUgnot > 0 ? `${s.sendUgnot}ugnot` : "",
    max_deposit: "",
    pkg_path: s.pkgPath,
    func: s.func,
    args: s.args,
  });
  return {
    messages: [{ type_url: "/vm.m_call", value: MsgCall.encode(msg).finish() }],
    fee: { gas_wanted: BigInt(s.gasWanted), gas_fee: `${s.feeUgnot}ugnot` },
    memo: s.memo ?? "",
    signatures: [] as { pub_key?: { type_url: string; value: Uint8Array }; signature: Uint8Array; session_addr: string }[],
  };
}

export function signBytes(s: CallSpec, tx: ReturnType<typeof buildUnsigned>): Uint8Array {
  const payload = {
    chain_id: s.chainId,
    account_number: s.accountNumber,
    sequence: s.sequence,
    fee: { amount: s.feeUgnot > 0 ? [{ denom: "ugnot", amount: String(s.feeUgnot) }] : [], gas: String(s.gasWanted) },
    msgs: decodeTxMessages(tx.messages),
    memo: tx.memo,
  };
  return new TextEncoder().encode(encodeCharacterSet(sortedJsonStringify(payload)));
}

/** Returns the protobuf-encoded signed transaction, ready to broadcast. */
export async function signCall(s: CallSpec): Promise<Uint8Array> {
  const tx = buildUnsigned(s);
  const bytes = signBytes(s, tx);
  const sig = await Secp256k1.createSignature(sha256(bytes), s.card.priv);
  tx.signatures.push({
    pub_key: { type_url: Secp256k1PubKeyType, value: PubKeySecp256k1.encode({ key: s.card.pub33 }).finish() },
    signature: new Uint8Array([...sig.r(32), ...sig.s(32)]),
    session_addr: s.card.address,
  });
  return Tx.encode(tx).finish();
}
