const baseUrl = process.env.APP_URL || "http://localhost:3000";
const promoItemId = process.argv[2];

async function main() {
  if (!promoItemId) {
    console.error("Gunakan: npm run test:oversell -- <promoItemId>");
    process.exit(1);
  }

  const requests = Array.from({ length: 20 }, (_, idx) =>
    fetch(`${baseUrl}/api/store/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        buyerName: `Penguji ${idx + 1}`,
        items: [{ promoItemId, qty: 1 }],
      }),
    }).then((res) => res.status)
  );

  const statuses = await Promise.all(requests);
  const summary = statuses.reduce<Record<number, number>>((acc, status) => {
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});
  console.log("Hasil uji konkuren 20 request:", summary);
}

main();
