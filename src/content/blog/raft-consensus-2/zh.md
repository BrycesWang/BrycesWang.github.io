---
title: "深入浅出 Raft（二）：日志复制一致性与跨任期提交边界"
date: 2026-12-07
summary: "剖析 AppendEntries 的前驱匹配不变量，以及 Raft 论文 Figure 8 中“为何绝不能直接按多数派提交旧任期日志”。"
tags: ["Distributed Systems", "Raft", "Storage"]
column: "distributed-notes"
columnOrder: 2
linkedProject: "tracelens"
---

## 1. 日志匹配不变量（Log Matching Property）

Leader 在发送 `AppendEntries` 时，总会附带紧邻新日志前一条记录的 `(prevLogIndex, prevLogTerm)`。只有当 Follower 在相同位置拥有完全相同的任期号时，才会追加新日志；否则直接拒绝，触发递减回退或快速冲突跳过。

![Raft 日志复制与当前任期提交边界示意图](./log-pipeline.svg)

## 2. 为什么不能直接计数提交旧任期日志？

这是实现 Raft 最容易踩坑的安全边界（论文 Figure 8）：如果一条旧任期的日志虽然已复制到多数节点，但在当前 Leader 尚未追加并提交任何**当前任期（Current Term）**日志之前就贸然推进 `commitIndex`，一旦发生连续切主，该日志仍可能被拥有更高任期末尾日志的节点覆盖。

因此，**Leader 只能通过计数直接提交当前任期的日志条目**，并通过日志匹配性质间接顺带提交之前的全部旧任期日志。
