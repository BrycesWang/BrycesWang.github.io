---
title: "Demystifying Raft (Part 2): Log Replication & Cross-Term Commit Safety"
date: 2026-12-07
summary: "Unpacking the AppendEntries induction check and why Raft Figure 8 forbids committing entries from older terms by counting replicas alone."
tags: ["Distributed Systems", "Raft", "Storage"]
column: "distributed-notes"
columnOrder: 2
linkedProject: "tracelens"
---

## 1. The Log Matching Invariant

Every `AppendEntries` RPC carries `(prevLogIndex, prevLogTerm)` immediately preceding the new entries. Followers accept the batch only if their local log matches at that exact coordinate, establishing an inductive safety invariant across the entire prefix.

![Raft Log Replication & Current-Term Commit Rule](./log-pipeline.svg)

## 2. The Figure 8 Commit Subtlety

Even if a log entry from a **previous term** is stored on a majority of servers, a new Leader **must never commit it directly by replica count**. Without first replicating an entry from its **own current term** to a majority, a subsequent election could still elect a Candidate with a higher-term last entry and overwrite the uncommitted old-term slot.

Once a current-term entry reaches quorum, all preceding entries become safely committed by transitivity.
