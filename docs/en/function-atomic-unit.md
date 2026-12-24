---
title: "Function: the atomic unit of code"
description: "The First Nine Guide, block 1: complexity, resources, and concurrency safety"
tags: [first-nine, series, performance, functions]
block: 1
---

# Function: the atomic unit of code

***

![Illustration](../assets/first-nine/heroes/v3/01-function.webp)

Functions are the basic unit of every application. Requests call functions; some are fast, some are slow. To reason about performance, I classify functions by a few traits:

1. Algorithmic complexity.
2. Resource profile.
3. Concurrency safety.

Let's go in order.

***

## Algorithmic complexity

A function is a building block of performance. The first and roughest estimate of its behavior is Big-O.

Before you roll your eyes: no heavy math here. To analyze slow code you only need to:

- tell O(1) from O(n^2)
- understand that O(n log n) is the boundary; beyond it there is only pain
- notice when an algorithm suddenly becomes O(n!)

<div class="exc-scene exc-scene--desk" data-scene="function-atomic-unit_02"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="function-atomic-unit_02-phone"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

Above the yellow line performance starts degrading as data volume grows.

Here are examples and thresholds for n:

<div class="exc-scene exc-scene--desk" data-scene="function-atomic-unit_03"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="function-atomic-unit_03-phone"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

***

## Resource profiles

Speed is not the whole story; we're doing performance engineering.

Some functions wait on disk, network, or cache. Others burn CPU.

Classify functions early (ideally while writing them):

- IO-bound - waits on network, disk, or DB
- CPU-bound - parses and computes
- Memory-bound - limited by RAM speed. CPU metrics show 100% busy, but most of that time the CPU waits for data from memory
- GPU-bound - obviously, uses the GPU

This tells you where the bottleneck hides: CPU, memory, socket, or the algorithm itself.

<div class="exc-scene exc-scene--desk" data-scene="function-atomic-unit_04"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="function-atomic-unit_04-phone"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

***

## Concurrency safety

If code runs in parallel - and it almost always does - ask two questions:

- will we corrupt shared data?
- will we block our neighbors?

Three categories:

- Thread-safe - can be called from any thread
- Thread-unsafe - can break everything
- Conditionally safe - safe only under certain conditions

**Thread-safe:**

1. Works with immutable data.
2. Has no shared mutable state.
3. Synchronizes access to shared data (locks).
4. Changes shared state with one atomic operation.

**Thread-unsafe:**

1. Mutates global state without synchronization.
2. Uses static mutable variables without synchronization.
3. Does non-atomic read-modify-write.
4. Examples: strtok() in C, SimpleDateFormat in Java.

**Conditionally safe:**

1. Safe under external synchronization.
2. Read-only operations on shared data.

***

## Call overhead

Every function call, if the compiler did not inline the function, allocates its own memory region called a stack frame.

Each call creates a new frame at the top of the stack; when the function completes, the frame is removed. Frame size depends on local variables: from zero bytes to kilobytes.

<div class="exc-scene exc-scene--desk" data-scene="function-atomic-unit_stack-desk"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="function-atomic-unit_stack-phone"><noscript>Diagram. JavaScript is needed to view it.</noscript></div>

**Why should you care?**

Simple:

- Creating a stack frame takes a few CPU cycles, sometimes tens (fast, but it hurts in tight loops).

The longer the call chain, the more overhead adds up and the more stack it takes (hello, stack overflow). Lambdas that capture variables cost even more: they add a closure object and an indirect call.

Dirty hack: inline functions. They remove the frame cost.

***

## Common traps (to go) {#common-traps-take-them-with-you}

**Loops:**

- String concatenation in a loop (str += char often becomes O(n^2)).
- Nested loops over large collections (especially unbounded ones).

**Stack overflow risk:**

- Each call creates a stack frame: from zero bytes to kilobytes, depending on local variables.
- Deep recursion will exhaust the stack: a JVM thread gets 1-2 MB by default, the main thread on Linux usually gets 8 MB.

**Hybrid-bound functions:**

- Blocking I/O inside CPU functions is hard to debug and scale. Avoid it.

> Next up: a breakdown of **[runtime models](runtime-models.md)**.
