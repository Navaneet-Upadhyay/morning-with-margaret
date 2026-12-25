// Run "node check-ai.js" to find out why AI mode is not working. It never prints your key.
try {
  process.loadEnvFile(new URL(".env", import.meta.url));
} catch {
  console.log(
    "PROBLEM: no .env file next to check-ai.js (check it is not called .env.txt).",
  );
  process.exit(1);
}

const key = process.env.GEMINI_API_KEY || "";
if (!key) {
  console.log("PROBLEM: .env has no GEMINI_API_KEY=your_key line.");
  process.exit(1);
}

for (const model of [
  ...new Set([
    process.env.GEMINI_MODEL || "gemini-helium",
    "gemini-helium",
    "gemini-3.8-flash",
    "gemini-3.5-flash-lite",
  ]),
]) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Say hello in five words." }] }],
        }),
      },
    );
    if (res.ok) {
      console.log(
        `WORKING: ${model}. Put GEMINI_MODEL=${model} in .env, then restart server.js.`,
      );
      process.exit(0);
    }
    const data = await res.json().catch(() => ({}));
    console.log(
      `${model}: error ${res.status} ${String(data.error?.message || "")
        .replaceAll(key, "[key]")
        .slice(0, 200)}`,
    );
  } catch (err) {
    console.log(`${model}: could not connect (${err.name})`);
  }
}
console.log(
  "No model worked. Send the lines above (they do not contain your key).",
);
