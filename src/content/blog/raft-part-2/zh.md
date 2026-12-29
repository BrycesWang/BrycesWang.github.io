---
title: "确定性仿真测试（DST）：在单核 CPU 里跑完一万次网络分区"
date: 2026-04-02
summary: "线上偶发一次的“脑裂 Bug”往往最难复现。把网络、磁盘与时钟全部抽象成由单一随机种子驱动的虚拟事件队列，让任何 Bug 用一串 Seed 就能 100% 重放。"
tags: ["Rust", "Raft", "DST", "WAL Pipeline"]
column: "distributed-consensus"
columnOrder: 2
linkedProject: "miniraft"
badge:
  zh: "专栏 · 共识引擎 #02"
  en: "Column · Consensus #02"
plate: "assets/journal/dst.webp"
---

分布式系统测试最令人绝望的一句话，莫过于：“本地跑了一百遍测试全绿，凌晨三点上线遇到交换机抖动却触发了状态机分叉。”传统集成测试把真实的 TCP 套接字、操作系统调度器和墙上时钟混在一起，导致故障完全不可复现。

## 一、消灭一切非确定性源头

受 FoundationDB 与 TigerBeetle 启发，我在 `MiniRaft-RS` 里把整个共识引擎做成了纯内存状态机，所有外部 I/O 全部注入为 trait：虚拟时钟（Virtual Clock）、可控丢包/乱序的虚拟交换机，以及能模拟掉电半写的虚拟 WAL 盘。

- **单线程事件循环**：不依赖 OS 线程抢占，调度顺序完全由优先队列时间戳决定。
- **单一 Seed 驱动**：所有乱序延迟、分区切割与节点重启均来自同一个 `ChaCha8Rng::seed_from_u64(seed)`。
- **时间加速**：跳过真实 `sleep()`，虚拟时钟瞬间推进，1 秒钟即可模拟真实世界 40 分钟的集群震荡。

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

## 二、Seed 复现带来的心理安全感

当 CI 跑完 10,000 组混沌种子并在 `seed = 0x7a91c04` 捕获到一条罕见的日志截断冲突时，我不再需要翻几百兆线上日志去猜发生了什么——只需在本地执行 `cargo test -- --seed 0x7a91c04`，就能逐帧单步调试到出错前的第 412 个微秒。
