---
title: "Demystifying Raft (Part 1): Logical Terms & Leader Election Intuition"
date: 2026-12-05
summary: "Why distributed systems cannot trust wall-clock time: breaking down Raft Terms, randomized timeouts, and election safety."
tags: ["Distributed Systems", "Raft", "Rust"]
column: "distributed-notes"
columnOrder: 1
linkedProject: "miniraft"
---

## 1. Why Logical Terms Matter

Without synchronized physical clocks, servers can pause or partition unpredictably. Raft divides time into monotonically increasing **Terms** acting as a cluster-wide logical clock.

Whenever a node receives an RPC carrying a stale `Term`, it immediately rejects the request. Conversely, observing a higher `Term` forces any Leader or Candidate to step down to `Follower`, eliminating split-brain overwrites.

## 2. Three-State Transition & Co-located Markdown Assets

Every server operates in one of three states: `Follower`, `Candidate`, or `Leader`. Click the diagram below to zoom in via the built-in Lightbox (referenced directly via `./raft-state.svg` in the same folder and shared across both Chinese and English versions):

![Raft 3-State Transition: Follower → Candidate → Leader (Click to zoom)](./raft-state.svg)

To prevent simultaneous elections from splitting votes indefinitely, Raft randomizes election timeouts across `150ms–300ms`, allowing a single Candidate to secure a majority quorum swiftly.

## 3. Up-to-Date Log Check in Rust

A voter only grants its vote if the Candidate's log is **at least as up-to-date** as its own local log:

```rust
pub fn handle_request_vote(&mut self, req: VoteRequest) -> VoteResponse {
    if req.term < self.current_term {
        return VoteResponse::reject(self.current_term);
    }
    if req.term > self.current_term {
        self.step_down(req.term);
    }

    let can_vote = self.voted_for.is_none() || self.voted_for == Some(req.candidate_id);
    let log_up_to_date = (req.last_log_term, req.last_log_index)
        >= (self.log.last_term(), self.log.last_index());

    if can_vote && log_up_to_date {
        self.voted_for = Some(req.candidate_id);
        return VoteResponse::grant(self.current_term);
    }
    VoteResponse::reject(self.current_term)
}
```

> Continue to **Part 02** of this column below to explore `AppendEntries` consistency checks and cross-term commit rules.
