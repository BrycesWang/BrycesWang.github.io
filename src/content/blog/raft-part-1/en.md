---
title: "Raft Terms & Election Safety: Proving Single-Leader Invariants from Scratch"
date: 2026-03-18
summary: "Why physical wall clocks fail under network splits, and how pigeonhole quorum intersection plus durable term fencing guarantee at most one leader per term."
tags: ["Rust", "Raft", "DST", "WAL Pipeline"]
column: "distributed-consensus"
columnOrder: 1
linkedProject: "miniraft"
badge:
  zh: "专栏 · 共识引擎 #01"
  en: "Column · Consensus #01"
plate: "assets/journal/raft.webp"
---

When engineers write their first replicated service, the most seductive mistake is **trusting wall-clock timestamps to decide who is authoritative**. In production clusters, NTP slews, hypervisor pauses, and multi-second GC stalls routinely convince two healthy nodes that the other is dead — creating a split-brain dual-leader disaster.

## 1. Replacing Wall Clocks with Logical Terms

Raft’s first breakthrough is discarding synchronized physical time altogether, slicing cluster history into monotonically increasing integers called `Term`s. Every RPC carries the sender’s `current_term`; any node observing a higher term immediately steps down to Follower and fences off stale requests.

> Core Invariant (Election Safety): At most one legitimate Leader can be elected in any given Term.

## 2. Quorum Intersection & Durable Vote Fencing in Rust

Every server casts **at most one vote per term**, and it must flush `(current_term, voted_for)` to stable storage before transmitting `vote_granted = true`. By the pigeonhole principle, any two strict majorities intersect in at least one node — making two simultaneous majority winners within the same term mathematically impossible.

```rust title="rust · miniraft-rs/src/election.rs" badge="Election Guard"
pub fn handle_vote_request(&mut self, req: RequestVoteArgs) -> RequestVoteReply {
    if req.term < self.current_term {
        return RequestVoteReply::reject(self.current_term);
    }
    if req.term > self.current_term {
        self.step_down(req.term); // resets voted_for = None
    }

    let can_vote = self.voted_for.is_none() || self.voted_for == Some(req.candidate_id);
    let log_up_to_date = (req.last_log_term, req.last_log_index)
        >= (self.log.last_term(), self.log.last_index());

    if can_vote && log_up_to_date {
        self.voted_for = Some(req.candidate_id);
        self.storage.persist_hard_state(self.current_term, self.voted_for)?;
        return RequestVoteReply::grant(self.current_term);
    }
    RequestVoteReply::reject(self.current_term)
}
```

## 3. Why Log Freshness Completes the Proof

One-vote-per-term alone stops dual leaders inside one term, but a lagging node could still win a higher term and overwrite committed entries. Adding the `log_up_to_date` tuple comparison ensures every elected leader already contains every entry committed by previous quorums — closing the loop on Leader Completeness.
