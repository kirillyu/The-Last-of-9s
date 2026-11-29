/*
 * runtime-sheet-en.js - English text of the block 4 cheat sheets (runtime-sheet.js), looked up by the Russian string.
 * runtime-sheet.js loads this file on English pages only. A Russian string without an entry stays Russian on the
 * English page, and the sheet warns about it in the console: add the entry here when a Russian text changes.
 * Code, flags, metric names and numbers stay as they are.
 */
window.RT_SHEET_EN = {
  // modes and interface
  'наивный': 'naive',
  'без лимитов': 'no limits',
  'идеальный': 'ideal',
  ': что видит рантайм в вариантах деплоя': ': what the runtime sees in each deploy option',
  'Заметки': 'Notes',
  'показать': 'show',
  'свернуть': 'hide',
  'закрыть': 'close',
  'шаг': 'step',
  'развернуть': 'expand',
  'Сохранить шпаргалку как PNG': 'Save the cheat sheet as PNG',
  'Рекомендации': 'Recommendations',
  'Память': 'Memory',

  // Go
  'Runtime model: горутины на OS-потоках (M:N)': 'Runtime model: goroutines on OS threads (M:N)',
  'NumCPU() = 128 (ядра ноды)': 'NumCPU() = 128 (node cores)',
  'GOMEMLIMIT: нет': 'GOMEMLIMIT: not set',
  'CPU в Go': 'CPU in Go',
  'GOMAXPROCS: сколько OS-потоков одновременно исполняют Go-код.': 'GOMAXPROCS: how many OS threads run Go code at the same time.',
  'runtime.NumCPU() квоту не видит никогда, только cpuset.': 'runtime.NumCPU() never sees the quota, only cpuset.',
  'До Go 1.25 лимиты не читаются: GOMAXPROCS равен числу ядер ноды.': 'Before Go 1.25 limits are not read: GOMAXPROCS equals the number of node cores.',
  'С Go 1.25 (go 1.25 в go.mod) GOMAXPROCS берется из CPU limit, но не меньше 2. requests он не видит.':
    'Since Go 1.25 (go 1.25 in go.mod) GOMAXPROCS comes from the CPU limit, but not less than 2. It does not see requests.',
  'Задайте GOMAXPROCS из requests через переменную окружения.': 'Set GOMAXPROCS from requests with an environment variable.',
  'automaxprocs тоже читает только limit.': 'automaxprocs also reads only the limit.',
  'GOMEMLIMIT ставьте в 70-90% от limits.memory: сам Go лимит памяти не читает.': 'Set GOMEMLIMIT to 70-90% of limits.memory: Go does not read the memory limit by itself.',
  'Горутины раскладывает по OS-потокам (pthread) планировщик Go.': 'The Go scheduler puts goroutines on OS threads (pthread).',
  'GOMAXPROCS = 128 при квоте 2 CPU: Go упирается в квоту, CPU throttling': 'GOMAXPROCS = 128 with a 2 CPU quota: Go hits the quota, CPU throttling',
  'GOMAXPROCS = 2 из limits при гарантии 1 CPU: CPU throttling, GC не знает границы контейнера':
    'GOMAXPROCS = 2 from limits with a 1 CPU guarantee: CPU throttling, the GC does not know the container bounds',
  'До 128 потоков при гарантии 1 CPU: деградация': 'Up to 128 threads with a 1 CPU guarantee: degradation',
  'GOMAXPROCS из requests: рантайм понимает границы контейнера': 'GOMAXPROCS from requests: the runtime knows the container bounds',

  // JVM 11+
  'Runtime model: пул потоков (Tomcat, Jetty), event loop (Netty)': 'Runtime model: thread pool (Tomcat, Jetty), event loop (Netty)',
  'Metaspace: без лимита': 'Metaspace: no limit',
  'DirectMemory: до Xmx': 'DirectMemory: up to Xmx',
  'GC: Serial, 1 поток': 'GC: Serial, 1 thread',
  'Metaspace: до 128 MiB': 'Metaspace: up to 128 MiB',
  'DirectMemory: до 128 MiB': 'DirectMemory: up to 128 MiB',
  'Что зависит от числа CPU в JVM': 'What depends on the CPU count in the JVM',
  'ForkJoinPool.commonPool: CPU - 1 потоков (parallelStream, CompletableFuture).': 'ForkJoinPool.commonPool: CPU - 1 threads (parallelStream, CompletableFuture).',
  'Потоки GC (у Serial GC всегда 1).': 'GC threads (Serial GC always has 1).',
  'Tomcat и Jetty: 200 потоков, от CPU не зависят.': 'Tomcat and Jetty: 200 threads, they do not depend on CPU.',
  'Свой код: Executors.newFixedThreadPool(availableProcessors()).': 'Your own code: Executors.newFixedThreadPool(availableProcessors()).',
  'Память JVM в контейнере (JDK 11+)': 'JVM memory in a container (JDK 11+)',
  'Xmx = 25% от limits.memory (MaxRAMPercentage=25).': 'Xmx = 25% of limits.memory (MaxRAMPercentage=25).',
  'Xms по умолчанию маленький: 16 MiB при лимите 1 GiB, а не равен Xmx.': 'Xms is small by default: 16 MiB with a 1 GiB limit, not equal to Xmx.',
  'Metaspace не ограничен, direct memory по умолчанию до Xmx.': 'Metaspace has no limit, direct memory goes up to Xmx by default.',
  'CompressedClassSpaceSize: 1 ГиБ адресов, в RSS только занятое.': 'CompressedClassSpaceSize: 1 GiB of addresses, only the used part is in RSS.',
  'Стек потока: 1 МБ на x64, 2 МБ на arm64.': 'Thread stack: 1 MB on x64, 2 MB on arm64.',
  'При памяти меньше 2 ГиБ JVM берет Serial GC.': 'With less than 2 GiB of memory the JVM picks Serial GC.',
  'Задайте MaxRAMPercentage, MaxMetaspaceSize, MaxDirectMemorySize.': 'Set MaxRAMPercentage, MaxMetaspaceSize, MaxDirectMemorySize.',
  'Сумма лимитов плюс стеки, JIT и GC должна влезть в limits.memory. Универсального числа нет.':
    'The sum of the limits plus stacks, JIT and GC must fit into limits.memory. There is no universal number.',
  'Потоки JVM один к одному ложатся на OS-потоки (pthread).': 'JVM threads map one to one to OS threads (pthread).',
  'Троттлинг на старте, скачки латенси, off-heap утечки': 'Throttling at startup, latency spikes, off-heap leaks',
  '128 ядер вместо 1 CPU: огромное число потоков, борьба за ресурсы': '128 cores instead of 1 CPU: a huge number of threads fighting for resources',
  'Параллелизм по requests: без троттлинга и лишних потоков': 'Parallelism sized by requests: no throttling and no extra threads',

  // JVM 21+
  'Runtime model: виртуальные потоки (Project Loom, Java 21+)': 'Runtime model: virtual threads (Project Loom, Java 21+)',
  'Что меняется с Virtual Threads': 'What changes with Virtual Threads',
  'От числа CPU зависит и пул carrier-потоков: parallelism = availableProcessors().': 'The carrier thread pool also depends on the CPU count: parallelism = availableProcessors().',
  '-XX:ActiveProcessorCount=1 задает и его. Флаг jdk.virtualThreadScheduler.parallelism нужен, только если хочется другое число.':
    '-XX:ActiveProcessorCount=1 sets it too. The jdk.virtualThreadScheduler.parallelism flag is needed only if you want a different number.',
  'jdk.virtualThreadScheduler.maxPoolSize: до скольких carrier-потоков пул может вырасти (по умолчанию 256).':
    'jdk.virtualThreadScheduler.maxPoolSize: how many carrier threads the pool can grow to (256 by default).',
  'Pinning в JDK 21': 'Pinning in JDK 21',
  'Pinning в JDK 25': 'Pinning in JDK 25',
  'Внутри synchronized и в native-коде виртуальный поток держит carrier вместе с собой.': 'Inside synchronized and in native code, a virtual thread holds on to its carrier.',
  'synchronized больше не пинит (с JDK 24), держит carrier только native-код.': 'synchronized no longer pins (since JDK 24), only native code holds the carrier.',
  'Искать: -Djdk.tracePinnedThreads=full или JFR jdk.VirtualThreadPinned.': 'How to find it: -Djdk.tracePinnedThreads=full or JFR jdk.VirtualThreadPinned.',
  'Искать: JFR jdk.VirtualThreadPinned (флаг tracePinnedThreads удален).': 'How to find it: JFR jdk.VirtualThreadPinned (the tracePinnedThreads flag was removed).',
  'maxPoolSize (опыт автора)': "maxPoolSize (author's experience)",
  'Fail-fast и предсказуемость: parallelism или 2 x parallelism.': 'Fail-fast and predictability: parallelism or 2 x parallelism.',
  'Смешанная нагрузка, редкий pinning: 4-8 x parallelism.': 'Mixed load, rare pinning: 4-8 x parallelism.',
  'Больше 16 x parallelism только после замеров: обычно это прячет баги.': 'More than 16 x parallelism only after measurements: usually it hides bugs.',
  'Тяжелые ThreadLocal под миллионами виртуальных потоков растят heap: для контекста запроса лучше ScopedValue.':
    'Heavy ThreadLocal values under millions of virtual threads grow the heap: for request context ScopedValue is better.',
  'Стек виртуального потока лежит в heap, своего стека OS-потока у него нет.': "A virtual thread's stack lives in the heap, it has no OS thread stack of its own.",
  'Только тяжелые потоки JVM ложатся на OS-потоки (pthread). Виртуальные нет.': 'Only heavy JVM threads map to OS threads (pthread). Virtual ones do not.',
  'Как в JVM 11+: троттлинг, планировщик virtual threads тоже по лимитам': 'Like in JVM 11+: throttling, the virtual thread scheduler also follows limits',
  '128 тяжелых потоков при гарантии 1 CPU: дерутся за CPU': '128 heavy threads with a 1 CPU guarantee: they fight for CPU',
  'Параллелизм по requests: предсказуемое поведение': 'Parallelism sized by requests: predictable behavior',

  // Node.js
  'Runtime model: event loop, пул потоков libuv для fs, dns, crypto': 'Runtime model: event loop, libuv thread pool for fs, dns, crypto',
  'event loop: 1 поток': 'event loop: 1 thread',
  'libuv pool: 4 потока (по умолчанию)': 'libuv pool: 4 threads (default)',
  'os.cpus().length = 128 (ядра ноды)': 'os.cpus().length = 128 (node cores)',
  'CPU в Node.js': 'CPU in Node.js',
  'Сам Node.js по числу CPU потоки не создает: event loop один, пул libuv по умолчанию 4 (UV_THREADPOOL_SIZE).':
    'Node.js itself does not create threads based on the CPU count: one event loop, the libuv pool is 4 by default (UV_THREADPOOL_SIZE).',
  'os.availableParallelism() видит квоту с Node 22.17 и 24.2 (2 при limits: 2), в Node 20 вернет 128. os.cpus() показывает все ядра.':
    'os.availableParallelism() sees the quota since Node 22.17 and 24.2 (2 with limits: 2), in Node 20 it returns 128. os.cpus() shows all cores.',
  'Event loop один на процесс. Параллелизм для JS: несколько процессов (cluster, реплики) или worker_threads, у каждого свой event loop.':
    'One event loop per process. Parallelism for JS: several processes (cluster, replicas) or worker_threads, each with its own event loop.',
  'У процесса Node 22 в простое 7 OS-потоков (main, потоки V8 для GC и JIT). С первой задачей для libuv их 11: пул создается при первом обращении.':
    'An idle Node 22 process has 7 OS threads (main, V8 threads for GC and JIT). With the first task for libuv there are 11: the pool is created on first use.',
  '1 процесс на 1 CPU из requests, масштабируйтесь репликами или cluster.': '1 process per 1 CPU from requests, scale with replicas or cluster.',
  'UV_THREADPOOL_SIZE поднимайте только при большой нагрузке на fs, dns и crypto.': 'Raise UV_THREADPOOL_SIZE only under heavy load on fs, dns and crypto.',
  'Все потоки Node.js это pthread в Linux.': 'All Node.js threads are pthreads in Linux.',
  'Проблем минимум, кроме CPU throttling на CPU-bound задачах': 'Few problems, except CPU throttling on CPU-bound tasks',
  'Почти ничего не меняется, но и параллелизма не появится': 'Almost nothing changes, but you get no parallelism either',

  // Python
  'Runtime model: пул процессов (Gunicorn workers), event loop (Uvicorn, asyncio)': 'Runtime model: process pool (Gunicorn workers), event loop (Uvicorn, asyncio)',
  'mode: 1 процесс, threads = 5': 'mode: 1 process, threads = 5',
  'GIL: Python-код в 1 потоке': 'GIL: Python code in 1 thread',
  'workers = 4 (4 процесса)': 'workers = 4 (4 processes)',
  'os.cpu_count() = 128 (ядра ноды)': 'os.cpu_count() = 128 (node cores)',
  'CPU в Python (CPython)': 'CPU in Python (CPython)',
  'Квоту не видит: os.cpu_count() и os.process_cpu_count() показывают ядра ноды.': 'Does not see the quota: os.cpu_count() and os.process_cpu_count() show node cores.',
  'GIL: в стандартной сборке байткод в один момент выполняет один поток, 1 GIL на процесс.': 'GIL: in the standard build only one thread runs bytecode at a time, 1 GIL per process.',
  'Сборка без GIL с 3.14 поддерживается официально, но не по умолчанию.': 'The build without the GIL is officially supported since 3.14, but it is not the default.',
  'Потоки помогают на I/O. Для CPU-bound нужны процессы (gunicorn workers).': 'Threads help with I/O. CPU-bound work needs processes (gunicorn workers).',
  '1 процесс = 1 CPU из requests.': '1 process = 1 CPU from requests.',
  'C-библиотеки ограничьте: OPENBLAS_NUM_THREADS=1 и аналоги.': 'Limit C libraries: OPENBLAS_NUM_THREADS=1 and similar.',
  'Потоки: 1 на CPU-bound, 8-10 на I/O-bound (опыт автора). Они умножаются на число процессов.':
    "Threads: 1 for CPU-bound, 8-10 for I/O-bound (author's experience). They multiply by the number of processes.",
  'preload: приложение грузится один раз до fork и экономит память. max-requests (+jitter) перезапускает воркеры.':
    'preload: the app loads once before fork and saves memory. max-requests (+jitter) restarts workers.',
  'Воркеры это процессы Linux, threads это pthread.': 'Workers are Linux processes, threads are pthreads.',
  'Обычно ок, но троттлинг возможен': 'Usually fine, but throttling can happen',
  'Процессы по requests, потоки для I/O': 'Processes sized by requests, threads for I/O',

  // Ruby
  'Runtime model: пул процессов (Puma workers, Unicorn), пул потоков (Puma)': 'Runtime model: process pool (Puma workers, Unicorn), thread pool (Puma)',
  'Etc.nprocessors = 128 (ядра ноды)': 'Etc.nprocessors = 128 (node cores)',
  'CPU в Ruby (MRI)': 'CPU in Ruby (MRI)',
  'Etc.nprocessors квоту не видит никогда (sched_getaffinity), только cpuset.': 'Etc.nprocessors never sees the quota (sched_getaffinity), only cpuset.',
  'Concurrent.processor_count тоже. Квоту видит Concurrent.available_processor_count (concurrent-ruby 1.3+).':
    'Concurrent.processor_count does not see it either. Concurrent.available_processor_count sees the quota (concurrent-ruby 1.3+).',
  'Puma по умолчанию: 1 процесс и до 5 потоков. WEB_CONCURRENCY=auto (Puma 6.5+) берет available_processor_count.':
    'Puma by default: 1 process and up to 5 threads. WEB_CONCURRENCY=auto (Puma 6.5+) uses available_processor_count.',
  'Sidekiq: concurrency 5 по умолчанию, от CPU не зависит.': 'Sidekiq: concurrency 5 by default, it does not depend on CPU.',
  'Процессы и потоки': 'Processes and threads',
  'GVL: Ruby-код в один момент выполняет один поток, даже с Thread.new. Потоки полезны для I/O.': 'GVL: only one thread runs Ruby code at a time, even with Thread.new. Threads are useful for I/O.',
  'Реальный параллелизм только процессами (workers).': 'Real parallelism only with processes (workers).',
  'Ractors обходят GVL, но пока незрелые и не дружат с популярными гемами (опыт автора).':
    "Ractors get around the GVL, but they are still immature and do not work well with popular gems (author's experience).",
  '1 Ruby-процесс = 1 CPU из requests: WEB_CONCURRENCY = requests.cpu.': '1 Ruby process = 1 CPU from requests: WEB_CONCURRENCY = requests.cpu.',
  'Грязный хак для Puma, но работает: on_worker_boot { ActiveRecord::Base.establish_connection }.': 'A dirty hack for Puma, but it works: on_worker_boot { ActiveRecord::Base.establish_connection }.',
  'Воркеры это процессы Linux, RAILS_MAX_THREADS это pthread.': 'Workers are Linux processes, RAILS_MAX_THREADS threads are pthreads.',
  'Чаще всего терпимо, но троттлинг возможен': 'Mostly tolerable, but throttling can happen',
  'Автонастройка берет все ядра ноды: слишком много процессов': 'Auto-tuning uses all node cores: too many processes',
  'Воркеры по requests, потоки внутри воркера': 'Workers sized by requests, threads inside each worker',

  // PHP-FPM
  'Runtime model: пул процессов (PHP-FPM)': 'Runtime model: process pool (PHP-FPM)',
  'nproc = 128 (ядра ноды)': 'nproc = 128 (node cores)',
  'www.conf из образа': 'www.conf from the image',
  'CPU в PHP-FPM': 'CPU in PHP-FPM',
  'Число CPU PHP-FPM не использует: воркеров столько, сколько задано в pm.*.': 'PHP-FPM does not use the CPU count: there are as many workers as pm.* sets.',
  'nproc и getconf _NPROCESSORS_ONLN квоту не видят (128).': 'nproc and getconf _NPROCESSORS_ONLN do not see the quota (128).',
  'Пул процессов: каждый воркер живет долго и обслуживает один запрос за раз.': 'Process pool: each worker is long-lived and serves one request at a time.',
  'Режимы': 'Modes',
  'static: фиксированное число процессов (pm.max_children).': 'static: a fixed number of processes (pm.max_children).',
  'dynamic: создает и убирает процессы (pm.start_servers и другие).': 'dynamic: creates and removes processes (pm.start_servers and others).',
  'ondemand: создает процессы только на входящие запросы.': 'ondemand: creates processes only for incoming requests.',
  'Выбирайте static.': 'Choose static.',
  'pm.max_children = cpu.requests для CPU-bound, чуть больше для I/O-bound.': 'pm.max_children = cpu.requests for CPU-bound, a bit more for I/O-bound.',
  'Число процессов ограничено памятью: (limits.memory - opcache - накладные) / память на процесс.':
    'Memory limits the number of processes: (limits.memory - opcache - overhead) / memory per process.',
  'pm.max_requests = 500-1000 против утечек памяти в воркерах.': 'pm.max_requests = 500-1000 against memory leaks in workers.',
  'Воркеры это процессы PHP-FPM, потоки в обработке запроса не участвуют.': 'Workers are PHP-FPM processes, threads take no part in request handling.',
  'Упирается в лимиты, pm = dynamic дает скачки памяти': 'Hits the limits, pm = dynamic causes memory spikes',
  'pm = static, процессов = requests: стабильно и предсказуемо': 'pm = static, processes = requests: stable and predictable',

  // .NET
  'Runtime model: пул потоков (Kestrel), event loop для сокетов': 'Runtime model: thread pool (Kestrel), event loop for sockets',
  'CPU в .NET': 'CPU in .NET',
  'Квоту видит: Environment.ProcessorCount = меньшее из ядер, affinity и CPU limit (лимит округляется вверх).':
    'Sees the quota: Environment.ProcessorCount = the smallest of cores, affinity and CPU limit (the limit is rounded up).',
  'ThreadPool: минимум = ProcessorCount, максимум 32767 на 64-bit (.NET 9).': 'ThreadPool: minimum = ProcessorCount, maximum 32767 on 64-bit (.NET 9).',
  'Server GC в ASP.NET Core включен по умолчанию.': 'Server GC is on by default in ASP.NET Core.',
  'DOTNET_PROCESSOR_COUNT = requests: его видят все пулы и GC.': 'DOTNET_PROCESSOR_COUNT = requests: all pools and the GC see it.',
  'DOTNET_gcServer=1 нужен для консольных и worker-сервисов, в ASP.NET Core он уже включен. При 1 CPU рантайм все равно берет Workstation GC.':
    'DOTNET_gcServer=1 is needed for console and worker services, in ASP.NET Core it is already on. With 1 CPU the runtime uses Workstation GC anyway.',
  'DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1, если ICU не нужен.': 'DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=1 if you do not need ICU.',
  'Потоки .NET один к одному ложатся на OS-потоки (pthread).': '.NET threads map one to one to OS threads (pthread).',
  'Видит лимит 2 CPU, но троттлинг возможен': 'Sees the 2 CPU limit, but throttling can happen',
  'Видит 128 ядер и раздувает ThreadPool при гарантии 1 CPU': 'Sees 128 cores and inflates the ThreadPool with a 1 CPU guarantee',
  'Все пулы по requests': 'All pools sized by requests'
};
