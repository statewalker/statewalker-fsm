# The Build Cache: Speed-Up and Build Times for Platform Engineers

## 1. Benchmark showing the build cache speed-up
- Which benchmark shows the speed-up: the workload, repository and build targets measured, with and without the build cache.
- How the benchmark was run (cold vs. warm cache, hardware, repetitions) so platform engineers can reproduce it.
- The headline speed-up figure the benchmark shows and its limits.

## 2. Effect of the build cache on build times
- How the build cache changes build times for clean builds, incremental builds and CI pipelines.
- Where build times improve most (cache hits) and where they don't change or get worse (cache misses, invalidation, upload overhead).
- What platform engineers should measure to track build-time changes after enabling the build cache.
