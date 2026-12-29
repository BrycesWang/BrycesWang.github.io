---
title: "Raft 任期与选主安全：从零推导为什么不会出现双主"
date: 2026-03-18
summary: "为什么分布式系统里不能相信物理时钟？用“鸽巢原理 + 持久化任期栅栏”一步步拆解 Raft 如何在任意网络分区下守住单主底线。"
tags: ["Rust", "Raft", "DST", "WAL Pipeline"]
column: "distributed-consensus"
columnOrder: 1
linkedProject: "miniraft"
badge:
  zh: "专栏 · 共识引擎 #01"
  en: "Column · Consensus #01"
plate: "assets/journal/raft.webp"
---

写第一个分布式存储节点时，工程师最容易掉进的陷阱是：**试图用物理时间（Wall Clock）来判断“谁更新”**。但在真实机房里，NTP 跳变、虚拟机宿主机暂停、甚至一次 3 秒的 GC STW，都足以让两个节点同时坚信“对方已经宕机，现在我是唯一的 Leader”。

## 一、用逻辑任期（Term）取代物理时钟

Raft 的第一个优雅设计，是彻底抛弃全局物理时间，把集群生命周期切成单调递增的整数区间——`Term`。每一条 RPC 都必须携带发送者的 `current_term`。一旦节点收到更高任期的消息，就立刻退位为 Follower 并持久化新任期。

> 核心不变式（Election Safety）：在任意给定的 Term 内，整个集群最多只能选出一位合法 Leader。

## 二、多数派交集与 Rust 持久化边界

每个节点在同一任期内**最多投出一票**，且必须先将 `(current_term, voted_for)` 同步 `fsync` 到磁盘，才能返回 `vote_granted = true`。根据鸽巢原理，任意两个超过半数的投票集合必然至少共享一个节点，因此绝不可能出现两位候选人在同一任期同时凑齐多数派。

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

## 三、为什么还必须校验日志新鲜度？

仅靠“每任一票”只能防止同一任期出现双主，却无法阻止一个日志落后的旧节点抢走新任期领导权并覆盖已提交数据。于是 `log_up_to_date` 检查补上了最后一块拼图：只有日志至少与多数派一样新的候选人，才能赢得选票。这让所有已经 Commit 的条目天然存在于每一位未来 Leader 的本地日志中。
