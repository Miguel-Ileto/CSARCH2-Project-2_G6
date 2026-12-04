let blockNum = 0;
let wordNum = 0;
let blocks = [];
let simulationSteps = []; //Stores step-by-step snapshots for playback
let viewMode = "";
let index = 0;
let playInterval = null;

document.addEventListener("DOMContentLoaded", function () {
  const form = document.forms["parameters"];
  const simWindow = document.getElementById("block-simulation-window");
  const seqInput = document.getElementById("access-sequence");
  const memoryList = document.getElementById("memory-list");

  document.getElementById("start-sim").disabled = true;
  document.getElementById("back-step").disabled = true;
  document.getElementById("forward-step").disabled = true;
  document.getElementById("stop-reset").disabled = true;

  // Render the fixed 1024 Main Memory blocks on load
  function renderMainMemory() {
    if (!memoryList) return;
    memoryList.innerHTML = "";
    for (let i = 0; i < 1024; i++) {
      const mmItem = document.createElement("div");
      mmItem.id = `mm-block-${i}`;
      mmItem.textContent = `MM Block #${i}`;
      memoryList.appendChild(mmItem);
    }
  }
  renderMainMemory();
  
  // Helper validating and reading current block count n
  function getValidatedCacheBlocks() {
    const nExp = parseInt(form["nblock"].value, 10);
    if (isNaN(nExp) || nExp < 2) {
      alert("Number of cache blocks must be at least 4 (exponent >= 2).");
      return null;
    }
    return 2 ** nExp; // n = total cache blocks
  }

  //Clears Full Trace Log
  function clearTraceLogSim(){
    const traceLogs = document.getElementsByClassName("trace-log-sim");
    while (traceLogs.length > 0){
      traceLogs[0].remove();
    }
  }

 function blockReset() {
  for (let i = 0; i < blocks.length; i++) {
    blocks[i].className = "cache-block";
    blocks[i].innerHTML = `<strong>Block #${i}</strong><br>Empty`;
  }
}

  function addTraceLog(index){
    const newLog = document.createElement("p");
    newLog.className = "trace-log-sim";
    newLog.textContent = "MM Block #" + simulationSteps[index].accessedBlock + " (" + ((simulationSteps[index].isHit) ? "True" : "False") + ") to Cache Block #" + simulationSteps[index].targetSlot;
    document.getElementById("trace-log-output").appendChild(newLog);
  }

  function blockReplace(index) {
  const step = simulationSteps[index];
  blocks.forEach((b) => (b.className = "cache-block"));

  const targetBlock = blocks[step.targetSlot];
  targetBlock.classList.add(step.isHit ? "hit" : "miss");
  targetBlock.innerHTML = `<strong>Block #${step.targetSlot}</strong><br>MM Block #${step.accessedBlock}<br><small>${step.isHit ? "HIT" : "MISS"}</small>`;
  }

 function updateStats(index) {
  const current = simulationSteps[index];
  const hitRate = (current.hits / current.stepNumber) * 100;
  const missRate = (current.misses / current.stepNumber) * 100;
  const aveMemoryAccess = current.totalCycles / current.stepNumber;

  const statsOutput = document.getElementById("stats-output");
  statsOutput.innerHTML = `
    <div><strong>1. Total Memory Accesses:</strong> ${current.stepNumber}</div>
    <div><strong>2. Cache Hit Count:</strong> ${current.hits}</div>
    <div><strong>3. Cache Miss Count:</strong> ${current.misses}</div>
    <div><strong>4. Cache Hit Rate:</strong> ${hitRate.toFixed(2)}%</div>
    <div><strong>5. Cache Miss Rate:</strong> ${missRate.toFixed(2)}%</div>
    <div><strong>6. Avg Memory Access Time:</strong> ${aveMemoryAccess.toFixed(2)} cycles</div>
    <div><strong>7. Total Memory Access Time:</strong> ${current.totalCycles} cycles</div>
  `;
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
  document.getElementById("btn-mid").addEventListener("click", () => {
    const n = getValidatedCacheBlocks();
    if (!n) return;

    const firstHalf = [];
    for (let i = 0; i < n; i++) firstHalf.push(i);

    const fullRange = [];
    for (let i = 0; i < 2 * n; i++) fullRange.push(i);

    const sequence = [
      ...firstHalf,
      ...fullRange,
      ...fullRange,
      ...[...firstHalf].reverse(),
      ...[...fullRange].reverse(),
      ...[...fullRange].reverse(),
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

  // Core Simulation Engine: FA + LRU / MRU & Read Policy Timing
   function runSimulationEngine(config) {
    const {
      numCacheBlocks,
      wordsPerBlock,
      replacementPolicy, // LRU or MRU
      readPolicy,        // non-load-through or load-through
      cacheTime,
      memTime,
      sequence,
    } = config;

     // Cache slots: null = empty or { memBlock: number, lastUsed: number }
    const cache = new Array(numCacheBlocks).fill(null);
    const steps = [];

    let hits = 0;
    let misses = 0;
    let totalCycles = 0;

     sequence.forEach((memBlock, stepIndex) => {
      let hitIndex = cache.findIndex(
        (slot) => slot !== null && slot.memBlock === memBlock
      );

      let isHit = false;
      let targetSlot = -1;
      let evictedBlock = null;
      let stepCycles = 0;

      if (hitIndex !== -1) {
        // --- CACHE HIT ---
        isHit = true;
        hits++;
        targetSlot = hitIndex;
        cache[hitIndex].lastUsed = stepIndex;

        // Hit takes 1 cache access
        stepCycles = cacheTime;
      } else {
        // --- CACHE MISS ---
        isHit = false;
        misses++;

        // Check for an empty cache block first
        const emptyIndex = cache.findIndex((slot) => slot === null);

        if (emptyIndex !== -1) {
          targetSlot = emptyIndex;
        } else {
          // Cache is full -> Apply FA + LRU or FA + MRU replacement
          let chosenIndex = 0;
          for (let i = 1; i < numCacheBlocks; i++) {
            if (replacementPolicy === "LRU") {
              // Smallest lastUsed timestamp = Least Recently Used
              if (cache[i].lastUsed < cache[chosenIndex].lastUsed) {
                chosenIndex = i;
              }
            } else {
              // Largest lastUsed timestamp = Most Recently Used
              if (cache[i].lastUsed > cache[chosenIndex].lastUsed) {
                chosenIndex = i;
              }
            }
          }
          targetSlot = chosenIndex;
          evictedBlock = cache[chosenIndex].memBlock;
        }

        // Place new block in cache
        cache[targetSlot] = {
          memBlock: memBlock,
          lastUsed: stepIndex,
        };

        // Read Policy Miss Penalty Timing
        if (readPolicy === "load-through") {
          // Load-through: check cache + fetch critical word from memory
          stepCycles = cacheTime + memTime;
        } else {
          // Non-load-through: check cache + transfer entire block (W words) + deliver word from cache
          stepCycles = cacheTime + wordsPerBlock * memTime + cacheTime;
        }
      }

      totalCycles += stepCycles;

      // Save snapshot of this step
      steps.push({
        stepNumber: stepIndex + 1,
        accessedBlock: memBlock,
        isHit,
        targetSlot,
        evictedBlock,
        stepCycles,
        totalCycles,
        hits,
        misses,
        // Deep copy cache state at this exact step
        cacheSnapshot: cache.map((slot) => (slot ? { ...slot } : null)),
      });
    });

    return steps;
  }
  
  // Form Submission
  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const wExp = parseInt(form["nword"].value, 10);
    const nExp = parseInt(form["nblock"].value, 10);
    const cacheTime = parseInt(form["cacheTime"].value, 10);
    const memTime = parseInt(form["memTime"].value, 10);

    if (isNaN(wExp) || wExp < 1) {
      alert("Block size must be at least 2 words (exponent >= 1).");
      return;
    }
    if (isNaN(nExp) || nExp < 2) {
      alert("Number of cache blocks must be at least 4 blocks (exponent >= 2).");
      return;
    }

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

    wordNum = 2 ** wExp;
    blockNum = 2 ** nExp;

    // Reset visual cache blocks
    simWindow.innerHTML = "";
    blocks = [];
    for (let i = 0; i < blockNum; i++) {
      const newBlock = document.createElement("div");
      newBlock.className = "cache-block";
      newBlock.innerHTML = `<strong>Block #${i}</strong><br>Empty`;
      simWindow.appendChild(newBlock);
      blocks[i] = newBlock;
    }

    // Run simulation engine and save steps
    simulationSteps = runSimulationEngine({
      numCacheBlocks: blockNum,
      wordsPerBlock: wordNum,
      replacementPolicy: form["replacementPolicy"].value,
      readPolicy: form["readPolicy"].value,
      cacheTime,
      memTime,
      sequence: parsedSeq,
    });

    pausePlayback();
    clearTraceLogSim();
    document.getElementById("stats-output").innerHTML = "";
    document.getElementById("pause-sim").disabled = true;
    
    document.getElementById("start-sim").disabled = false;

    index = 0;
    console.log("Simulation Steps Computed:", simulationSteps);
  });

   function pausePlayback() {
    if (playInterval !== null) {
      clearInterval(playInterval);
      playInterval = null;
    }
    document.getElementById("pause-sim").disabled = true;
  }

  function renderUpToStep(currentCount) {
    clearTraceLogSim();
    blockReset();

    const simSteps = document.createElement("p");
    simSteps.className = "trace-log-sim";
    simSteps.textContent = "Simulation Begin:";
    document.getElementById("trace-log-output").appendChild(simSteps);

    if (currentCount <= 0) {
      document.getElementById("stats-output").innerHTML = "";
      document.getElementById("back-step").disabled = true;
      document.getElementById("forward-step").disabled = simulationSteps.length === 0;
      return;
    }

    for (let i = 0; i < currentCount; i++) {
      addTraceLog(i);
      blockReplace(i);
    }

    updateStats(currentCount - 1);

    const traceWindow = document.getElementById("trace-log-output");
    traceWindow.scrollTop = traceWindow.scrollHeight;

    document.getElementById("back-step").disabled = currentCount <= 0;
    document.getElementById("forward-step").disabled = currentCount >= simulationSteps.length;
  }

  document.getElementById("pause-sim").disabled = true;

  document.getElementById("start-sim").addEventListener("click", () => {
    pausePlayback();
    document.getElementById("submit-button").disabled = true;
    document.getElementById("start-sim").disabled = true;
    document.getElementById("stop-reset").disabled = false;

    if (form["viewMode"].value === "final") {
      index = simulationSteps.length;
      renderUpToStep(index);
      document.getElementById("back-step").disabled = true;
      document.getElementById("forward-step").disabled = true;
    } else {
      if (index >= simulationSteps.length) {
        index = 0;
      }
      renderUpToStep(index);
      document.getElementById("pause-sim").disabled = false;

      playInterval = setInterval(() => {
        index++;
        renderUpToStep(index);

        if (index >= simulationSteps.length) {
          pausePlayback();
          document.getElementById("start-sim").disabled = false;
        }
      }, 600);
    }
});
document.getElementById("pause-sim").addEventListener("click", () => {
    pausePlayback();
    if (index < simulationSteps.length) {
      document.getElementById("start-sim").disabled = false;
    }
  });

  document.getElementById("back-step").addEventListener("click", () => {
    pausePlayback();
    if (index > 0) {
      index--;
      renderUpToStep(index);
      document.getElementById("start-sim").disabled = false;
    }
  });

  document.getElementById("forward-step").addEventListener("click", () => {
    pausePlayback();
    if (index < simulationSteps.length) {
      index++;
      renderUpToStep(index);
      if (index < simulationSteps.length) {
        document.getElementById("start-sim").disabled = false;
      }
    }
  });

  document.getElementById("stop-reset").addEventListener("click", () => {
    pausePlayback();
    clearTraceLogSim();
    blockReset();
    document.getElementById("stats-output").innerHTML = "";
    index = 0;

    document.getElementById("submit-button").disabled = false;
    document.getElementById("start-sim").disabled = false;
    document.getElementById("pause-sim").disabled = true;
    document.getElementById("back-step").disabled = true;
    document.getElementById("forward-step").disabled = true;
    document.getElementById("stop-reset").disabled = true;
  });
});
