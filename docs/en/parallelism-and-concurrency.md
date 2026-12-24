---
publish_at: "2026-12-24T18:01:00+01:00"
title: "Concurrency and parallelism: CPU"
description: "The First Nine Guide, block 6: where concurrency turns into a CPU queue and throttling"
tags: [first-nine, series, cpu, scheduler, cfs, concurrency]
block: 6
---

# Concurrency and parallelism: CPU


***

![Illustration](../assets/first-nine/heroes/v3/parallelism-and-concurrency_cover.webp)

We start a new section with a puzzle. An application runs on the CPU in one thread: it does 10 operations per second, and each one needs 100 ms of CPU. We give the application 10 threads and expect 100 operations per second. But we get the same 10 operations per second, and each one now takes a full second instead of 100 ms. Concurrency grew 10 times, and parallelism did not grow at all. Where did the 900 ms come from?

Even if the answer looks obvious, read to the end. By the end of the article we will have not just the answer to one puzzle, but a way to find these 900 ms in any service.

***

In the previous article, [Application footprint in operating system](application-footprint.md), we looked at how an application talks to the kernel: syscalls, thread states, WCHAN and PSI. It was a view of all resources at once.

Now let's talk about specific resources. And first in line is my favorite resource: CPU.

We know that work comes in different kinds, [On-CPU and Off-CPU](application-footprint.md#anatomy-of-work-on-cpu-and-off-cpu), but the work that uses CPU always lives inside an OS thread. A goroutine, a virtual thread or a callback in an event loop gets the CPU only through some OS thread.

***

## Concurrency and parallelism

Let me set a few definitions first, so that everyone knows what I mean.

**Concurrency** is how much work the application tries to run at the same time. We will look at it from the kernel side: these are OS threads that want CPU right now. Concurrency also exists on higher levels, inside the application itself: requests in a queue, goroutines, virtual threads. It does not always reach the kernel, and below we will see where it gets stuck.

**Parallelism** is how many cores you have: things can really happen in parallel only on different cores. You can get cores as a compute resource in different ways, with restrictions or with delays. But as long as the cores are there, you have this parallelism. From here on we count cores in CPU, like Kubernetes does: 1 CPU is one core.

When concurrency is bigger than parallelism, the extra work waits. Below are some addictive little diagrams. They show it all by themselves with a clear example.

***

## Meet CFS

But before we start, let's get to know who we are dealing with. First in line is the Linux scheduler: it decides which thread runs, when, and on which core. It is called [CFS](https://docs.kernel.org/scheduler/sched-design-CFS.html) (Completely Fair Scheduler). Since Linux 6.6 the selection algorithm is called [EEVDF](https://docs.kernel.org/scheduler/sched-eevdf.html), but the limits still work the old way, so below I just call it CFS.

OS threads that want to do something on a CPU (state `R`, we covered [thread states](application-footprint.md#0-process-states-running-vs-blocked) in the previous article) wait in a queue called the runqueue. Every core has its own runqueue. And here is what CFS does with these threads:

- **Routing.** A thread wakes up and wants CPU. CFS picks a core for it and puts it into the runqueue of that core.
- **Time slicing.** If the runqueue of one core has several threads, CFS does not wait until the current one finishes. It lets each of them run for a short slice and tries to pick the one that got less CPU than the others so far. This is where the Fair in the name comes from.

### cgroup and limit {#cgroup}

Linux can put processes into a group and limit the resources of that group. Such a group is called a [cgroup](https://docs.kernel.org/admin-guide/cgroup-v2.html). Every container in Kubernetes lives in a cgroup, but a cgroup can exist without a container too: for example, this is how systemd limits its services.

For CPU, a cgroup has a [limit](https://docs.kernel.org/admin-guide/cgroup-v2.html#cpu-interface-files): how much CPU time its threads can use per period. The default period is 100 ms. For example, the well-known `limits: 2` in Kubernetes becomes `cpu.max 200000 100000`, which means "please give me 200 ms of CPU time in every period (100 ms)". And `limits: 2` is not two specific physical cores, it is time on any cores.

There may be no limit at all. Without `limits`, `cpu.max` says `max 100000`: this cgroup has no limit. `requests` works in a different way: it sets the weight of the group (`cpu.weight`), and this weight matters only when neighbors fight for CPU.

The simplest example. A limit of half a core, `cpu.max 50000 100000`, and one thread that always wants to work. For the first 50 ms CFS lets it use the CPU, and then it makes the thread wait until the next period, even if the core stays empty. This waiting is called throttling. And finally, the first addictive diagram!

<div class="cpu-sim" data-scene="half"><noscript>Diagram: one thread with a 0.5 CPU limit, 50 ms of work and 50 ms of throttling in every period. JavaScript is required.</noscript></div>

### Kinds of waiting

You can wait for CPU for two reasons. From the outside they look alike, but they work differently.

- **Queue for a core (runqueue).** The core is busy with another thread. Our thread is in state `R`, sits in the runqueue and waits. Meanwhile [PSI](application-footprint.md#1-psi-overview) grows.
- **Throttling.** The limit for the period is used up. The thread is also in `R`, but CFS makes all threads of this cgroup wait until the next period, even if cores are free. PSI grows too. Whether we hit the limit is shown by the `container_cpu_cfs_throttled_periods_total` metric, more on it below.

What does the application see in both cases? Nothing. No error, no signal, no syscall that returns "wait". The code just runs slower than it should.

Now let's look at four threads that always want CPU. The diagram shows three modes one after another:

- **no limits.** A node with 8 cores and no limits.
- **2 cores.** We simply have only two cores in total.
- **limits: 2.** The same 8 cores, but the threads can spend no more than 200 ms of CPU in total in each period, on any cores.

<div class="cpu-sim" data-scene="modes"><noscript>Diagram: four CPU-bound threads on 8 cores with no limits, on a 2-core node and with limits: 2. JavaScript is required.</noscript></div>

With no limits all four threads run in parallel, and there is no queue. The lines are solid: each thread has its own core, and nobody waits for anything.

When there are physically only two cores, or only two are really available to the process, each core has two threads, and CFS switches between them in short slices: each one runs about half of the time, and they wait in the runqueue. And the most important part: throttling here is zero.

With `limits: 2` they get the same 200 ms per period, but in a different way: all four run together for the first 50 ms, and then all of them are throttled until the end of the period. This is why in the diagram `running` jumps between 4 and 0, while `parallelism` is 2: two cores are sort of available to us, but we get them in bursts.

In the 2-core case, cores can be unavailable for several reasons: noisy neighbors took them with their own load, you have a [cpuset](https://docs.kernel.org/admin-guide/cgroup-v2.html#cpuset), or the node really has few cores. For the thread it is all the same: the core is busy, wait in the runqueue.

In CPU time, having only two cores and being throttled give the same result. But in latency, the pain is on a different level. When cores are scarce, every thread waits often, but only a little: a few milliseconds at a time. With a limit, on the other hand, every 100 ms all threads wait together for 50 ms. If an operation lands on such a pause, it takes 50 ms longer for no reason.

### Limit, throttling and PSI

These three words go together and get mixed up all the time. The limit lives in `cpu.max`, and throttling happens only if there is a limit: on the cgroup itself or on a parent cgroup. Throttling is visible in three container metrics:

- `container_cpu_cfs_periods_total`. How many periods have passed.
- `container_cpu_cfs_throttled_periods_total`. In how many of them the limit ran out.
- `container_cpu_cfs_throttled_seconds_total`. Throttled time adds up across cores, so you can get more than one second per second.

[PSI](application-footprint.md#1-psi-overview) counts the time when threads wanted CPU and waited. `some` means at least one thread waited, `full` means all of them waited. And you do not need to load the CPU to 100% for this at all: it is enough that at some moment two threads needed the same core.

PSI grows when threads wait for CPU for any reason, and throttling is one of these reasons too. Whether we hit the limit is shown by `container_cpu_cfs_throttled_periods_total`: it grows. An overloaded node, where threads are short of cores, does not cause throttling by itself. Take a container whose usage is above its requests but below its limits. On an overloaded node it gets about its request, and from the outside this looks like throttling down to requests. But it did not use up its limit, so `container_cpu_cfs_throttled_periods_total` does not move: its threads just wait in the runqueue while the cores are busy with neighbors. This waiting is visible in PSI.

Limits are a way to restrict an application. They have some use, but not much. For example, some runtimes take their parallelism from limits: Go since 1.25 and the JVM do this. Without limits they see the cores of the whole node. This is strange, because only requests are guaranteed to us. How to set the runtime parallelism to match requests is covered in [block 4](ideal-deployment.md).

So my advice is this:

- **The application is important, and it must have enough resources.** Remove CPU limits. A limit throttles even when cores are free, and requests protect you from noisy neighbors: when cores are scarce, everyone gets a share by its weight.
- **The application behaves unpredictably and can disturb its neighbors.** It is better to set limits, but only for a while, until it gets fixed.

In any case, the most important thing is to make sure requests are enough for your load.

## Concurrency above or below parallelism

A classic from Go. `GOMAXPROCS` is how many OS threads Go can use at the same time to run code (we tuned it in [Ideal application deployment](ideal-deployment.md#go)). Before Go 1.25 by default it was equal to the number of cores the process sees. And limits do not hide cores: the process sees all cores of the node. So on a node with 4 cores and `limits: 2` we get `GOMAXPROCS=4`.

The load is the same as in the puzzle: 10 goroutines, each one runs operations of 100 ms of CPU without a break, `limits: 2`. The diagram shows three values of `GOMAXPROCS` one after another, and in each one something different limits the work:

<div class="cpu-sim" data-scene="gomaxprocs"><noscript>Diagram: 10 goroutines with operations of 100 ms of CPU, limits: 2, GOMAXPROCS 1, 2 and 4. JavaScript is required.</noscript></div>

- **`GOMAXPROCS=1`: we hit the runtime.** Go runs code in only one OS thread. The other 9 goroutines wait for their turn in the Go scheduler, and every operation takes a second instead of 100 ms. Half of the available cores sit idle.
- **`GOMAXPROCS=2`: the limiters match.** Two threads run, the available cores are fully used, an operation takes 500 ms.
- **`GOMAXPROCS=4`: we hit limits.** It does not get faster: on average it is the same 500 ms, only the load is uneven, and operations take from 400 to 600 ms. Four threads burn their 200 ms in about 50 ms, and sit throttled for the rest of the period.

## Where the queue lives: runtimes

In [Runtime models](runtime-models.md) we looked at execution models. For CPU only one thing matters: where the runtime keeps its queue of work. Here runtimes fall into two families.

- **They hand the queue to the kernel (1:1).** JVM with Jetty or Tomcat, PHP-FPM. This is the [thread pool](runtime-models.md#2-thread-pool) and [thread per request](runtime-models.md#1-thread-per-request): every piece of work lives in its own OS thread, one to one. The kernel sees all these threads, so such applications are easier to analyze by operating system metrics: while there are enough threads for all the work, the CPU queue is visible right away in PSI, and hitting the limit shows up as throttling. If there is more work than threads in the pool, the extra work waits in the queue of the pool itself, and the kernel does not see it.
- **They keep the queue to themselves (M:N).** Go and JVM [virtual threads](runtime-models.md#6-virtual-threads). There are many jobs (M), but only a few OS threads (N): `GOMAXPROCS` in Go, a pool of heavy threads in the JVM (newer JVMs call them carrier threads). The queue builds up in the runtime, and the kernel does not see it: in Go `go_sched_latencies_seconds` grows, in the JVM `jvm_threads_virtual_live_threads{scheduling_status="queued"}` from Micrometer grows.

Let's see where the work waits on one burst: 40 jobs at once, each one needs 10 ms of CPU, `limits: 2`, a node with 8 cores. In total the jobs need 400 ms of CPU, and `limits: 2` give 200 ms of CPU for every 100 ms, so all the work fits into two periods. We change only one thing: how many OS threads do the work.

<div class="cpu-sim" data-scene="where"><noscript>Diagram: a burst of 40 jobs of 10 ms with limits: 2 and a different number of threads: 200, 8 and 2. With 200 threads the queue is in the kernel: throttling and PSI. With 2 threads the queue is in the application, and the kernel does not see it. With 8 threads it is both. JavaScript is required.</noscript></div>

- **200 threads.** This is how a Jetty or Tomcat pool works by default. There are more threads than jobs, and for 40 jobs only 40 threads wake up. They run on all 8 cores and burn the limit very fast: in 25 ms. Then CFS throttles them until the end of the period. The whole queue is in the kernel: it shows up as throttling and in PSI.
- **8 threads.** Eight jobs run on eight cores and also burn the limit in 25 ms, and the rest wait in the queue of the pool. You can see both throttling and the queue in the application.
- **2 threads.** This is how Go 1.25 works by default with `limits: 2`: `GOMAXPROCS=2`. The kernel always sees two threads, there is no throttling, PSI does not grow. The other jobs wait in the queue of the application itself, and the kernel does not see it.

In all cases the same amount of CPU is spent, 400 ms. Only the place where the work waits is different. So the difference is not in the language, but in how many OS threads do the work at the same time.

Which option is better depends on who waits for the result. You can see it on the bottom strip of the diagram, where the number of finished jobs grows:

- **We wait for the whole batch.** A report, a batch, a recalculation: what matters is when everything is done. Here 200 threads are faster: everything is done by about 125 ms, and with two threads by 200 ms.
- **Each request waits on its own.** Here the picture is different. With two threads the answers come in a steady stream: the first ones after 10 ms, half of them by 100 ms. With 200 threads nothing is ready until 118 ms, and then almost all answers come at once. On the other hand, the slowest answer with two threads comes only after 200 ms.

So choose by what you measure: the time of the whole batch or the latency of single requests.

??? note "Exceptions"
    - Blocking syscalls in Go (file reads, cgo) hold an OS thread. While it is busy, the runtime may create a new one, and the kernel sees more threads than `GOMAXPROCS`.
    - A JVM virtual thread can get pinned to its carrier thread: in native frames, and before JDK 24 also inside `synchronized`, this was fixed in [JEP 491](https://openjdk.org/jeps/491). If it waits while pinned, the carrier thread waits with it, and the other virtual threads have fewer carrier threads left.
    - The carrier pool size by default is `availableProcessors()`, so it follows `-XX:ActiveProcessorCount` and the container limit.

## Micro-bursts and storms

An important note for winning arguments with developers! Imagine that from time to time our service has a CPU spike: the process eats up its limits and is throttled. Often this is a storm: many threads wake up almost at once. A burst of requests, client retries, timers, the start of garbage collection. For 1:1 runtimes this almost always means throttling, like with 200 threads in the diagram above.

If metrics are scraped every 15 seconds, we will barely see this on the CPU usage graph: a short burst is averaged together with the calm seconds around it. So it is useful to know how to find throttling, and why it can happen even without visibly high utilization. Throttling counters count events, so they do not lose a burst at any scrape interval.

!!! warning "Do not look at loadavg inside a container"
    - loadavg counts threads in `R` and in `D` and averages them over 1, 5 and 15 minutes, this is explained in detail in [Brendan Gregg's article](https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html). A 100 ms burst just dissolves in it.
    - `/proc/loadavg` inside a container shows the whole host: even in an empty container we will see the load of all the neighbors.
    - It barely sees throttled threads. Here's the funny part. Lower the CPU limit and our threads can spend longer waiting while loadavg actually drops. Throttling takes them out of the runqueue.

    Look at throttling and PSI instead of loadavg.

## What to watch in metrics

Container metrics come from cAdvisor ([cAdvisor metrics list](https://github.com/google/cadvisor/blob/master/docs/storage/prometheus.md), [PSI in Kubernetes](https://kubernetes.io/docs/reference/instrumentation/understand-psi-metrics/)).

<div class="metrics-table" markdown>

| Question | Metric | What you see |
| --- | --- | --- |
| Did we hit limits? | `rate(container_cpu_cfs_throttled_periods_total[5m]) / rate(container_cpu_cfs_periods_total[5m])` | The share of throttled periods. It grows during bursts, even when usage is low |
| How long did we wait in throttling? | `rate(container_cpu_cfs_throttled_seconds_total[5m])` | Seconds of throttling per second. They add up across cores, so they can be above 1 |
| Was there a CPU shortage? | `rate(container_pressure_cpu_waiting_seconds_total[5m])` | The share of time when the threads of the container waited for CPU. For any reason, throttling counts too |
| Is anyone on the node waiting for CPU? | Node PSI (`rate(node_pressure_cpu_waiting_seconds_total[5m])`) | The share of time when at least someone on the node waited for CPU: node overload, throttling of any container, or a process squeezed by a cpuset |

</div>

So if you see throttling, but the application barely uses any CPU, there definitely was a shortage :)

For containers in Kubernetes you do not have to build this by hand: the [Kubernetes / Views / Pods](https://grafana.com/grafana/dashboards/15760) dashboard already has usage against requests and limits and throttling for every container. PSI is not in the dashboard, so it is worth adding by hand. Node metrics are in the [System Footprint](dashboards.md) dashboard from the previous article.


## So, where did the 900 ms come from

Back to the puzzle. Let's start with something smart: this is where [Little's law](https://en.wikipedia.org/wiki/Little%27s_law) comes in handy. It is basically every perf engineer's bible. It links three numbers: how much work is in progress right now (concurrency), how much of it finishes per second (throughput) and how long each one takes (execution time):

**concurrency = throughput × execution time**

Let's put what we have into this formula. With one thread, one operation is in progress, and it takes 100 ms. With ten threads, 10 operations are in progress, and each one takes 1 s. After some hard math we get the throughput: 1 / 0.1 s and 10 / 1 s, in both cases 10 operations per second. This is what limits our performance: concurrency grew 10 times, but throughput did not, so execution time grew. Parallelism stayed at one: on average only one operation runs on the CPU at a time. Why? There are basically two options, and we have already covered both.

1. **Limits.** The application has `limits: 1`, so 100 ms of CPU per period. There are plenty of cores, ten threads run in parallel, burn their 100 ms in 10 ms and sit throttled for the next 90 ms.
2. **There really is only one core.** There are no limits, but only one core is really available to the application: a small node, a cpuset or noisy neighbors. CFS cuts the time of this core into slices and hands them to the ten threads in turn. The threads wait in the runqueue, and PSI grows. There is no throttling.

In both cases every operation gets its 100 ms of CPU, but spread over a whole second. For the other 900 ms the thread waits: throttled in the first case, in the runqueue in the second. The diagram shows both cases one after another: the numbers are the same, but the shape of the waiting is different.

<div class="cpu-sim" data-scene="little"><noscript>Diagram: 1 to 10 threads, each runs operations of 100 ms of CPU. 1 to 10 real cores or the same number of CPUs in limits. JavaScript is required.</noscript></div>

At the end of the diagram the application has 10 CPUs. Execution time is 100 ms again, and 100 operations complete per second, as we expected in the puzzle. With two CPUs execution time is half of what it was with one, with four CPUs a quarter. You can check it with the CPUs slider.

Metrics tell us which option we have in production:

- **The application is throttled.** It is the limits.
- **No throttling, but PSI grows.** We are short of cores.
- **No throttling or CPU pressure.** Check the runtime metrics.

So I recommend sizing CPU requests from the load: how many operations per second we expect, times the CPU time of one operation. In our case it is 100 ops/s × 0.1 s = 10 CPUs. This is the theoretical minimum with no headroom: the CPU is busy at 100%, and any burst goes to the queue again.

## Next: memory

With CPU, a thread either runs or waits for a core. Memory is different: it cannot be time-shared. When a group hits its memory limit, the kernel first tries to free some memory, and if that fails, it calls the OOM killer. We'll see how it picks a victim in [the memory chapter](memory.md).

***

> Previous: **[how an application leaves traces in the operating system](application-footprint.md)**.
>
> Next: **[Surviving the OOM killer: memory](memory.md)**.
