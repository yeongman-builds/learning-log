const initial = { onHand: 4, minimum: 6 };
const purchase = { id: "P01", quantity: 8, at: 9 };
const first = { id: "R01", orderId: "P01", quantity: 1, at: 11 };
const second = { id: "R02", orderId: "P01", quantity: 3, at: 15 };

function inventoryAt(asOf, receipts) {
  const ordersAvailable = purchase.at <= asOf;
  const seen = new Map();
  let received = 0;
  for (const receipt of receipts) {
    if (receipt.at > asOf) continue;
    if (!ordersAvailable || receipt.orderId !== purchase.id || receipt.at < purchase.at
        || !Number.isInteger(receipt.quantity) || receipt.quantity <= 0) {
      return { status: "review" };
    }
    const prior = seen.get(receipt.id);
    if (prior) {
      if (prior.at !== receipt.at || prior.quantity !== receipt.quantity) {
        return { status: "review" };
      }
      continue;
    }
    seen.set(receipt.id, receipt);
    received += receipt.quantity;
    if (received > purchase.quantity) return { status: "review" };
  }
  const onHand = initial.onHand + received;
  const incoming = ordersAvailable ? purchase.quantity - received : 0;
  return { onHand, incoming, status: onHand < initial.minimum ? "low" : "ok" };
}

const cases = [
  ["before ordering", inventoryAt(8, []), { onHand: 4, incoming: 0, status: "low" }],
  ["order placed but none received", inventoryAt(10, []), { onHand: 4, incoming: 8, status: "low" }],
  ["one unit arrived", inventoryAt(12, [first]), { onHand: 5, incoming: 7, status: "low" }],
  ["retry duplicates one receipt", inventoryAt(12, [first, { ...first }]), { onHand: 5, incoming: 7, status: "low" }],
  ["a delivery at 15 is future at 12", inventoryAt(12, [second, first]), { onHand: 5, incoming: 7, status: "low" }],
  ["both deliveries arrived", inventoryAt(15, [second, first]), { onHand: 8, incoming: 4, status: "ok" }],
  ["exactly the stated minimum", inventoryAt(12, [{ ...first, quantity: 2 }]), { onHand: 6, incoming: 6, status: "ok" }],
  ["same receipt ID with different quantity", inventoryAt(12, [first, { ...first, quantity: 2 }]), { status: "review" }],
  ["intake exceeds purchase order", inventoryAt(15, [first, { ...second, quantity: 8 }]), { status: "review" }],
  ["receipt references unknown order", inventoryAt(12, [{ ...first, orderId: "P99" }]), { status: "review" }]
];

for (const [name, actual, expected] of cases) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw Error(name + " expected " + JSON.stringify(expected) + " but received " + JSON.stringify(actual));
  }
}
const naivePromised = initial.onHand + purchase.quantity;
const naiveDuplicate = initial.onHand + first.quantity + first.quantity;
console.log(cases.length + "/10 passed; early order count " + naivePromised + " vs 4; duplicate receipt count " + naiveDuplicate + " vs 5.");
