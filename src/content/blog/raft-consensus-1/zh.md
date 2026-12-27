---
title: "深入浅出 Raft（一）：逻辑任期与领导者选举直觉"
date: 2026-12-05
summary: "为什么分布式系统不能依赖物理时钟？通过三态跃迁图拆解 Raft 任期（Term）、随机选举超时与选主安全性约束。"
tags: ["Distributed Systems", "Raft", "Rust"]
column: "distributed-notes"
columnOrder: 1
linkedProject: "miniraft"
---

## 1. 为什么需要 Term（逻辑任期）？

在没有全局同步原子钟的网络里，任意节点都可能随时经历 GC 停顿或网络分区。Raft 将时间切分为连续单调递增的**任期（Term）**，充当整个集群的逻辑单调时钟。

任何携带旧 `Term` 的 RPC 请求都会被接收方直接拒绝；而一旦节点发现更高的 `Term`，则会立刻退回 `Follower` 状态。这一极简规则彻底杜绝了“分区恢复后的旧主覆盖新数据”。

## 2. 节点三态跃迁与同目录插图演示

每个节点在任意时刻仅处于 `Follower`、`Candidate` 或 `Leader` 三种角色之一。你可以点击下方插图体验**灯箱放大预览**（该图片直接存放在当前文章同级目录下 `./raft-state.svg`，中英文版共用同一份图片文件）：

![Raft 三态跃迁示意图：Follower → Candidate → Leader（点击可放大）](./raft-state.svg)

为了防止多个节点在同一时刻超时并平分选票（Split Vote），Raft 将选举超时随机分散在 `150ms ~ 300ms` 区间内，无需外部协调器即可快速收敛出唯一主节点。

## 3. 核心投票安全性代码

Candidate 想要赢得选票，不仅任期不能落后，其本地日志还必须**至少与投票者一样新（Up-to-date）**：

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

> 下一篇我们将进入本专栏第 02 章，深入剖析 `AppendEntries` 日志复制与跨任期提交安全边界。
