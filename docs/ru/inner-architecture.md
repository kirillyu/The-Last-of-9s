---
title: "Typical web-application inner architecture"
description: "The First Nine Guide, блок 3: слои веб-приложения и внутренняя архитектура"
tags: [first-nine, series, architecture, http]
block: 3
---

# Typical web-application inner architecture

***

![Illustration](../assets/first-nine/heroes/v3/03-architecture.webp)

**Дисклеймер** - в реальном мире архитектуры приложений крайне разнообразны, но есть универсальные слои, которые встречаются почти везде. О них и поговорим.

***

В предыдущей серии мы говорили о том, как устроены рантаймы. Но рантайм сам по себе на хлеб не намажешь. Сегодня попробуем понять, что нужно реализовать в выбранном рантайме, чтобы заслужить звание веб-приложения.

Я пытался найти готовую литературу, которая бы объясняла веб-приложения независимо от рантайма и языка, но не нашёл. Поэтому собрал свою интерпретацию, чтобы решить две проблемы:

1. Многие инженеры не хотят погружаться в глубины работы приложения: кажется, что это невероятно сложно или непонятно с чего начать.
2. Встречается и обратное - слишком упрощённый взгляд: "есть коробочка, вход, выход и бизнес-логика посередине". Это размывает понимание того, какой ресурс потребляет та или иная функция.

Поехали - посмотрим и ресурсы, и кишки.

***

## Слои HTTP-запроса

Начнём с понимания того, через какие слои проходит HTTP-запрос. Для простоты выделим 4 слоя внутри приложения.

### NETWORK LAYER

**Суть:** превращает HTTP-запрос в структурированные данные для бизнес-логики.

<div class="exc-scene exc-scene--desk" data-scene="inner-architecture_02"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="inner-architecture_02-phone"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

**Что тут происходит:**

- socket listen на порту (8080, 443)
- accept connections - принимаем новые подключения
- TLS handshake - установка защищённого соединения: обмен ключами и подпись. На коротких соединениях это самая дорогая по CPU часть: шифрование самих данных стоит намного дешевле
- HTTP parsing - разбор заголовков и тела запроса

Часто тут думают, что это только IO-bound. При большом числе новых HTTPS-соединений CPU тоже начинает болеть.

### REQUEST PROCESSING

**Суть:** превращает HTTP-запрос в вызов функции и маршрутизирует к нужному обработчику.

<div class="exc-scene exc-scene--desk" data-scene="inner-architecture_03"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="inner-architecture_03-phone"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

**Что тут происходит:**

- deserialize (JSON/XML/Proto) - разбор тела запроса в объекты
- validation & auth - проверка токенов, прав доступа, валидация данных
- rate limiting - контроль частоты запросов
- request routing - определение handler по URL

Про рейты важно сказать: memory-bound - это чаще локальные лимиты. Распределённые лимиты обычно в Redis и это уже IO.

### BUSINESS LOGIC

**Суть:** выполняет основную логику приложения - то, ради чего существует сервис.

<div class="exc-scene exc-scene--desk" data-scene="inner-architecture_04"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="inner-architecture_04-phone"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

**Что тут происходит:**

- domain operations - основные алгоритмы и бизнес-правила
- calculations - вычисления и обработка данных
- external API calls - обращения к сторонним сервисам
- database queries - запросы к PostgreSQL/MySQL/MongoDB
- cache operations - локальный кеш в памяти или Redis/Memcached по сети

Этот слой получает приз SRE симпатий как самый проблемный. Тут и медленные SQL, и блокировки, и внешние API без таймаутов, и тяжёлые вычисления O(n!).

### RESPONSE FORMATION

**Суть:** упаковывает результат обратно в HTTP-ответ и отправляет клиенту.

<div class="exc-scene exc-scene--desk" data-scene="inner-architecture_05"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="inner-architecture_05-phone"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

**Что тут происходит:**

- сериализация (JSON/XML/Proto)
- compression (gzip/brotli) - сжатие больших ответов
- encryption - шифрование для HTTPS
- send to socket - отправка байтов по сети

Проблемы те же, что и у первого слоя.

### Полная картина

<div class="exc-scene exc-scene--desk" data-scene="inner-architecture_layers-desk"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="inner-architecture_layers-phone"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

***

## Внутренняя архитектура

Теперь, когда у нас есть представление о слоях, попробуем нарисовать это как абстрактную архитектуру, будто у нас микросервисы.

<div class="exc-scene exc-scene--desk" data-scene="inner-architecture_07"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

<div class="exc-scene exc-scene--phone" data-scene="inner-architecture_07-phone"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>

Знакомимся с объектами. Их может быть больше или меньше в реальности. Тут главное подход: выносим в отдельную сущность всё, что имеет независимый пул воркеров или любую работу за пределами приложения.

Список:

- **HTTP Ingress** - входная точка, первичная маршрутизация, load balancing между инстансами.
- **Dispatcher** - распределяет запросы между воркерами, управляет очередями и приоритетами.
- **Worker Execution** - место выполнения бизнес-логики, контроллеры и сервисы.
- **Runtime Overhead** - GC, планировщики, thread scheduling. Название нарочито жёсткое, чтобы подчеркнуть цену рантайма.
- **Cache Access** - in-memory кеши и внешние кеши (Redis/Memcached).
- **Scripting & Serialization** - JSON/XML/Protobuf сериализация, template engines, трансформации данных.
- **Logging & Instrumentation** - структурированное логирование и трейсинг.
- **External Interaction** - базы, очереди, HTTP API, микросервисы.

Почему это важно? Простой пример с таймаутами:

- В бизнес-логике делаем SQL-запрос в БД. У приложения свой пул соединений к базе, например HikariCP.
- Пулы к БД заняты, воркер висит и ждёт, когда освободится подключение.
- В итоге копятся горутины или забивается пул воркеров.

Да, это решается таймаутом в пуле, но чем более реактивный рантайм, тем чаще это упускают.

### Мешочек с советами

Работая с внутренней архитектурой, проще соблюдать паттерны отказоустойчивости:

- таймауты и TTL на внутренних очередях
- bulkhead и разделение пулов внутри приложения (например, отдельные для CPU и IO)
- fallback механики, вплоть до внутренних circuit breaker

Про паттерны будет много отдельных статей.

***

На этом пока всё.

> В следующем выпуске мы закончим проектировать идеальное приложение и **[пойдём его деплоить](ideal-deployment.md)**.
>
> В предыдущей серии - **[разбирались с тем, какие есть модели рантайма](runtime-models.md)**.

Подписывайся на канал [@r9yo11yp9e](https://t.me/r9yo11yp9e) - будем искать девятки вместе.
