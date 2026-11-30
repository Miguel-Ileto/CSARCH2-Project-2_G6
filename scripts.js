var blockNum = 0
var wordNum = 0
var blocks = []

function sendParameters() {
    blockNum = document.forms["parameters"]["nblock"].value;
    wordNum = document.forms["parameters"]["nword"].value;
    blockNum = 2 ** blockNum
    wordNum = 2 ** wordNum
    console.log(blockNum)
    console.log(wordNum)
    document.getElementById("block-simulation-window")
    for (let i = 0; i < blockNum; i++) {
        const newBlock = document.createElement("div");
        newBlock.className = "cache-block";
        newBlock.innerText = "Block #" + i;
        document.getElementById("block-simulation-window").appendChild(newBlock);
        blocks[i] = newBlock;
    }
}