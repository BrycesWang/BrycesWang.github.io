---
title: "Deterministic Simulation Testing: Running 10,000 Network Partitions on One Core"
date: 2026-04-02
summary: "Heisenbugs under network partitions are notorious to reproduce. Abstracting clocks, sockets, and disks behind a single PRNG seed lets us replay any cluster failure deterministically."
tags: ["Rust", "Raft", "DST", "WAL Pipeline"]
column: "distributed-consensus"
columnOrder: 2
linkedProject: "miniraft"
badge:
  zh: "专栏 · 共识引擎 #02"
  en: "Column · Consensus #02"
plate: "assets/journal/dst.webp"
---

The most dreaded sentence in distributed engineering is: “All integration tests passed locally, yet a switch flap at 3 AM diverged our state machine.” Traditional cluster tests bind directly to live TCP sockets, OS thread scheduling, and real wall clocks — turning rare bugs into irreproducible ghosts.

## 1. Eliminating Every Source of Non-Determinism

Inspired by FoundationDB and TigerBeetle, `MiniRaft-RS` keeps the consensus core strictly pure. Every external side effect — time, packet delivery, and WAL persistence — is injected behind deterministic traits driven by a single seeded PRNG.

- **Single-threaded event loop**: execution order follows a priority queue of virtual timestamps, never OS thread preemption.
- **One master seed**: packet reordering, asymmetric partitions, and abrupt power loss all flow from `ChaCha8Rng::seed_from_u64(seed)`.
- **Accelerated virtual time**: skipping real sleeps lets one CPU core simulate 40 minutes of violent network churn in under a second.

```rust title="rust · miniraft-rs/src/sim_net.rs" badge="Deterministic Event Loop"
pub fn step_cluster(&mut self, max_ticks: u64) -> Result<(), SafetyViolation> {
    while let Some(ev) = self.queue.pop_before(max_ticks) {
        self.clock = ev.deliver_at;
        if self.partitions.is_cut(ev.from, ev.to) {
            continue; // deterministically drop partitioned packet
        }
        let replies = self.nodes[ev.to].on_message(ev.payload);
        for msg in replies {
            let jitter = self.rng.gen_range(1..=18);
            self.queue.push(self.clock + jitter, msg);
        }
        self.assert_linearizable_state()?;
    }
    Ok(())
}
```

## 2. Confidence Through Time-Travel Seeds

When CI sweeps 10,000 chaos runs and flags a subtle log-truncation anomaly on `seed = 0x7a91c04`, I never have to guess from fragmented logs. Running `cargo test -- --seed 0x7a91c04` replays the exact packet interleaving down to virtual tick #412 on my laptop.
