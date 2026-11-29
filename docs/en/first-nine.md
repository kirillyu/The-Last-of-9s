---
title: "The First Nine Guide: what is this series"
series_home: true
description: "The map of The First Nine Guide: the path of one application from its creation to its first incident in production, nine blocks"
---

# The First Nine Guide

Nine blocks about the path of one application: from its creation to its first incident in production. Everything happens on one node: a node, a service, the code, nothing else. In blocks 1-3 we write the application, in block 4 we roll it out to production. In block 5 we come to the first incident and learn to tell where work waits: in the application or in the system. In blocks 6-9 we look for the cause in the OS: CPU, memory, disk, network.

## The map

<div class="tl9-floors-page-slot"></div>

## Where to start

- **From the beginning.** [Block 1](function-atomic-unit.md), then in order.
- **SREs and performance engineers.** Do not skip blocks 1-3. They show what you cannot see from the system side: how much work a function does, who runs it and how a service is built inside.
- **Developers.** You most likely know blocks 1-3. Start with [block 4](ideal-deployment.md) and go on: deployment, the first incident, the OS.

## What the first nine is

The First Nine is the first step. It gives confidence at the local level: one application, one container, one node. After the series you know where to look and what to check it with.

The series is written for two sides at once: for developers and for systems engineers. Performance and availability live on both sides.

## What is next

The Second Nine goes beyond one machine. There are many services, and the questions are different: how critical each one is, how they talk to each other, where the data lives and how not to take everything down at once.
