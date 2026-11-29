---
title: About
---

# About

**The Last of 9s** is an engineering blog where I share my experience and approaches on how to build processes from scratch and solve applied tasks around my favorite aspects of systems:

*   **Observability:** How to extract maximum value from the most common signals.
*   **Performance:** Where time is lost.
*   **Reliability:** Architecture and processes that don't crash (or crash gracefully).

## Briefly about me

10+ years in the industry: Telecom, Banking, Retail, startups. I started in performance engineering, then came SRE, tech lead and acting CIO. My densest experience came from a startup during hypergrowth: I was responsible for building performance engineering, observability and SRE practices from scratch. Now I am Customer Reliability Technical Lead and Head of Support at VictoriaMetrics.

I took part in 200+ production incidents myself. I analyzed 500+ incidents: found the root cause and worked out solutions. On the one hand, it gives me a lot of energy when I find the cause of an incident and remove it, saving users from a disaster. On the other hand, when you are on call, you want to sleep well. So I built Incident and Problem Management at one of the top 5 e-commerce companies in the CIS. It stabilized the business and cut the rate from several critical incidents a day to one non-critical incident a month.

When I analyze an incident, I try to think about all aspects: is the system built right, or does it artificially create a whole class of problems, is there enough observability, is it easy to make changes, and so on. That is why I fell in love with system design and observability. My performance engineering background helps me understand how highload systems behave in production, even the ones whose metrics are not great.

My special passion is problems at the boundaries between areas of responsibility, for example between the application and the OS. Such problems help find flaws in the processes of whole teams and departments. Fixing them is a special challenge that I have gone through many times and really love.

### Performance

*   This is where I grew as an engineer. As a performance engineer I was excited by every aspect of performance, and of course I wanted to go to production and see how all these performance bugs happen for real and whether they affect anyone at all. Looking for answers, I started to grow the QA Load & Performance community in Russia.
*   In performance work I actively fought two things. First: test scenarios that are too artificial and will never tell you how production will really live. Second: attempts to build performance test environments as 1 to 1 copies of production. They cost a fortune, and you still cannot get 100% identity.
*   For some time I helped grow the community around Yandex.Tank. My first article, 2017: [load testing PostgreSQL with JMeter, Yandex.Tank and Overload](https://habr.com/ru/articles/339014/) (in Russian).
*   Then I switched to JMeter. My first steps to make life easier for the community were in report automation: [jmeterReports](https://github.com/kirillyu/jmeterReports) builds a report in Confluence with Grafana dashboards after each test. There is a [talk about it at PerfConf #7](https://www.youtube.com/watch?v=PzsZnIxNuxA&t=517s) (in Russian).
*   In the end I decided to write my own and created a performance testing framework on top of JMeter DSL, which I successfully brought into the company's processes. It is written in Kotlin. You can watch the [talk at HighLoad 2022](https://www.youtube.com/watch?v=iDFBWczQVcg) or read the [article on Habr](https://habr.com/ru/companies/oleg-bunin/articles/682746/) (both in Russian).
*   As you can see, I really love open source. Here is some respect from the JMeter DSL authors: they added my PerfOps article to the [list of materials in their README](https://github.com/abstracta/jmeter-java-dsl#articles--talks), and my testimonial is on [their website](https://abstracta.github.io/jmeter-java-dsl/#hear-it-from-our-community).
*   I am still into performance, so you can find me in the [PerfConf program committee](https://perfconf.ru/).
*   Using my own growth as an example, I gave the talk [Load2SRE: from load to availability without losing performance](https://www.youtube.com/watch?v=BN5ZOPMolBU) at Heisenbug 2022, and there is a [text version](https://habr.com/ru/companies/ecom_tech/articles/734414/) (both in Russian).

### Observability

*   I built observability on open source tools for every corner of an infrastructure of 20,000 nodes: from racks and bare metal to frontend monitoring and distributed transaction tracing. I used eBPF a lot, for example for continuous profiling. These eBPF practices grew into the [coroot-grafana-dashboards](https://github.com/kirillyu/coroot-grafana-dashboards) project: Grafana dashboards on top of Coroot agents, metrics only, no UI and no ClickHouse ([demo](https://youtu.be/e5C6f9aSWSM)).
*   Before eBPF we used home-made tools. That is how a colleague and I made [ngraph-dashboard](https://github.com/kirillyu/ngraph-dashboard), a service dependency graph built from network connections between nodes ([demo](https://youtu.be/JSCnlfjGJuo)).
*   With the blog, I decided to collect best practices into dashboards. One of the first ones: [System Footprint](application-footprint.md), a method that uses OS metric traces to tell application problems from system problems, and the [Grafana dashboard](dashboards.md) for it.
*   When working with customers, observability is a very strong booster. One of the first things I decided to build at VictoriaMetrics is the metrics collector [vmgather](https://github.com/VictoriaMetrics/vmgather): it collects VictoriaMetrics internal metrics, hides sensitive data and prepares a package for offline analysis by the support team.

### Reliability

*   As the SRE lead, I was responsible for availability guarantees of every layer of the infrastructure and the product. One of the basic guarantees is resource availability. You can read about it in the co-authored article [How we fought overbooking in Kubernetes clusters](https://habr.com/ru/companies/ecom_tech/articles/735638/) (in Russian).
*   I already mentioned 500+ incidents above, but SREs love nines: my team's work took product availability from one nine to three.
*   Like every self-respecting availability lover, I implemented Incident Management, Error Budgets, SLO, Capacity Planning and FinOps from scratch. Along the way we built a nice [error budget dashboard](https://github.com/kirillyu/error-budget) ([demo](https://youtu.be/zup78o3R_cE)). We talked about SLI, SLO and SLA in the AvitoTech podcast: [AviCast #2](https://www.youtube.com/watch?v=gEd-gRjPFx8) (in Russian).
*   I worked closely with infrastructure teams on design patterns for databases, networking and load balancing, and with product teams on common requirements for service-to-service communication.

### Community

*   Conference speaker: Heisenbug, HighLoad, PerfConf, Raiffeisenbank Load Testing MeetUp. All talks are collected on the [Russian blog page](https://kirillyu.github.io/The-Last-of-9s/ru/blog.html).
*   Mentor in performance and SRE communities.
*   Join us in the [QA Load & Performance](https://t.me/qa_load) community (in Russian), we are 10k+ already.
*   The talk "Why engineers invest in communities" at Alexey Dolgushev's DevRel workshop: the [full version](https://devrelagency.ru/devrel-masterskaya) is paid, but the highlights are in free YouTube clips: [what an external community organizer does](https://www.youtube.com/watch?v=wTjgHkItDAQ), [why an engineer should join an external IT community](https://www.youtube.com/watch?v=qnpzmaZuyNs) (in Russian).

## Contacts

*   [Telegram Channel](https://t.me/r9yo11yp9e) (Main content, RU)
*   [GitHub](https://github.com/kirillyu)
*   [LinkedIn](https://www.linkedin.com/in/kirillyu/)
*   [Telegram PM](https://t.me/login40k)
