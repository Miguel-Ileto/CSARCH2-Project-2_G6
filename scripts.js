let blockNum = 0;
let wordNum = 0;
let blocks = [];

document.addEventListener("DOMContentLoaded", function () {
  const form = document.forms["parameters"];
  const simWindow = document.getElementById("block-simulation-window");
  const seqInput = document.getElementById("access-sequence");

  // Helper validating and reading current block count n
  function getValidatedCacheBlocks() {
    const nExp = parseInt(form["nblock"].value, 10);
    if (isNaN(nExp) || nExp < 2) {
      alert("Number of cache blocks must be at least 4 (exponent >= 2).");
      return null;
    }
    return 2 ** nExp; // n = total cache blocks
  }

  // Test Case A: Sequential (0 to 2n-1 twice)
  document.getElementById("btn-seq").addEventListener("click", () => {
    const n = getValidatedCacheBlocks();
    if (!n) return;

    const pass = [];
    for (let i = 0; i < 2 * n; i++) pass.push(i);
    const sequence = [...pass, ...pass];
    seqInput.value = sequence.join(", ");
  });

  // Test Case B: Mid-repeat
  // 0..n-1, then (0..2n-1) twice, then (n-1..0), then (2n-1..0) twice
  document.getElementById("btn-mid").addEventListener("click", () => {
    const n = getValidatedCacheBlocks();
    if (!n) return;

    const firstHalf = [];
    for (let i = 0; i < n; i++) firstHalf.push(i);

    const fullRange = [];
    for (let i = 0; i < 2 * n; i++) fullRange.push(i);

    const revFirstHalf = [...firstHalf].reverse();
    const revFullRange = [...fullRange].reverse();

    const sequence = [
      ...firstHalf,
      ...fullRange,
      ...fullRange,
      ...revFirstHalf,
      ...revFullRange,
      ...revFullRange,
    ];
    seqInput.value = sequence.join(", ");
  });

  // Test Case C: Random (64 accesses within 0 to 1023)
  document.getElementById("btn-rand").addEventListener("click", () => {
    const sequence = [];
    for (let i = 0; i < 64; i++) {
      sequence.push(Math.floor(Math.random() * 1024));
    }
    seqInput.value = sequence.join(", ");
  });

  // Form Submission & Input Validation
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const wExp = parseInt(form["nword"].value, 10);
    const nExp = parseInt(form["nblock"].value, 10);

    // Validate Minimums (min 2 words -> 2^1, min 4 blocks -> 2^2)
    if (isNaN(wExp) || wExp < 1) {
      alert("Block size must be at least 2 words (exponent >= 1).");
      return;
    }
    if (isNaN(nExp) || nExp < 2) {
      alert("Number of cache blocks must be at least 4 blocks (exponent >= 2).");
      return;
    }

    // Validate Access Sequence (must be integers between 0 and 1023)
    const rawSeq = seqInput.value
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s !== "");
    const parsedSeq = rawSeq.map(Number);

    if (
      parsedSeq.length === 0 ||
      parsedSeq.some((num) => !Number.isInteger(num) || num < 0 || num > 1023)
    ) {
      alert("Access sequence must contain valid block numbers between 0 and 1023.");
      return;
    }

    // Set Sizes & Clear Previous Cache Blocks
    wordNum = 2 ** wExp;
    blockNum = 2 ** nExp;
    simWindow.innerHTML = "";
    blocks = [];

    // Render Fresh Cache Blocks
    for (let i = 0; i < blockNum; i++) {
      const newBlock = document.createElement("div");
      newBlock.className = "cache-block";
      newBlock.innerHTML = `<strong>Block #${i}</strong><br>Empty`;
      simWindow.appendChild(newBlock);
      blocks[i] = newBlock;
    }

    console.log("Initialized:", {
      blockNum,
      wordNum,
      policy: form["replacementPolicy"].value,
      readPolicy: form["readPolicy"].value,
      viewMode: form["viewMode"].value,
      sequence: parsedSeq,
    });
  });
});
