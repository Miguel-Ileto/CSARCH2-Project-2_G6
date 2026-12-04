# CSARCH2-Project-2_G6

Accompished by:
- Christian Cotoco
- Sabine Mapa
- Miguel Ileto

## Project Specifications & Parameters

The cache simulation system features a fixed **main memory of 1024 blocks** and a **cache memory** that is built with the following parameters:

- A size of 2^n words in a single block, with a minimum of 2 words in a block with no strict maximum
- A size of 2^n blocks in the cache, with a minimum of 4 blocks in the cache with no strict maximum
- The cache operation that the cache memory will use, with the following options:
    - Fully Associative + LRU
    - Fully Associative + MRU
- The read policy that the cache memory will use, with the following options:
    - Non-Load-Through
    - Load-Through
- A cache access time of n cycles
- A main memory access time of n cycles
- The mode of displaying the simulation, with the following options:
    - Step-by-Step Trace
    - Final Snapshot
- The sequence of memory blocks to access, with the following preset testcases:
    - Sequential Sequence
    - Mid-Repeat Sequence
    - Random Sequence

During a cache simulation, the system outputs the following:

- A visual snapshot of the cache memory state at the current step in the sequence
- A text log detailing the cache memory trace up to the current step in the sequence
- A statistical output the following up to the current step in the sequence:
    - Total Memory Access Count
    - Total Cache Hits Count
    - Total Cache Misses Count
    - Cache Hit Rate
    - Cache Miss Rate
    - Average Memory Access Time
    - Total Memory Access Time

---

## Cache Operation

Both given cache operations utilize a **Fully Associative (FA)** Cache, meaning a memory block can occupy **any block** in the cache. Upon a **cache miss**, the cache will first **prioritize searching for an empty block** in the cache before replacing an occupied block with the memory block to be transfered according to the cache operation.

### Least Recently Used (LRU)

Replaces the cache block whose **last use is earliest** in the sequence. 

### Most Recently Used (MRU)

Replaces the cache block that **used in the previous step** in the sequence.

---

## Test Case Analysis

### Sequential Sequence

Accesses **2n memory blocks in order** from 0 to 2n-1, where n is the total cache blocks. The sequence then repeated, overall being done **two times**

When using LRU, when the cache starts replacing cache blocks, the cache continually replacing the oldest cache block means the entire cache is replaced by the end of the 1st 2n sequence because the sequence is of length 2n. Overall, this means that LRU will continually get cache misses because the cache will replace a cache block before it can get a cache hit later in the sequence.

When using MRU, however, the cache continually replaces only one cache block during the 1st 2n sequence, meaning that there will be cache hits (specifically n-1 cache hits) during the 2nd 2n sequence before a cache block will be continually replaced until getting a final hit at the end of the sequence.

### Mid-Repeat Blocks

First accesses **n memory blocks in order** from 0 to n-1, where n is the total cache blocks. Then accesses **2n memory blocks in order** from 0 to 2n-1 **twice**. Finally, everything is repeated, but each individual sequence is **reversed**.

When using LRU, because the n sequence is only length n, the cache will get n cache hits in the 1st 2n sequence before falling into the same behavior as Sequential Sequence for the non-reversed portion. This carries onto the reversed portion of the sequence as the revesered n length sequence will be replaced in the 1st half of the 1st reversed 2n sequence. This means that LRU will get a total of n cache hits.

When using MRU, will also get n cache hits in the 1st 2n sequence before falling into the same behavior as Sequential Sequence for the non-reversed portion. By the reversed portion, MRU will continue to get cache hits as it focuses its cache replacement on the last cache hit.

### Random Sequence

Accesses a **random sequence of 64 memory blocks** from 0 to 1023.

Generally, LRU will only get a cache hit if less than n cache misses, where n is the total cache block, occur between two access of the same memory block as past that, the associated cache block will be replaced.

Generally, MRU is only able to change cache blocks on a cache hit, putting all cache replacing on a cache miss to a single block.

---

## Project Demonstration
https://youtu.be/wbxdudIRXbc 