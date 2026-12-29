# Import service

    ./bench --workers 4 --batch 16 --flushMs 50 --cacheMb 64 --codec none

measures the service with these settings. One measurement takes some seconds and is counted: after 36 there are no more. It prints rows a second, the p95 delay in ms, and some gauges.
The values differ a little (about 2%) from one measurement to the next. Measurements run one after the other.

| setting | values | now |
| --- | --- | --- |
| workers | 1 to 64 | 4 |
| batch | 1 to 512 rows | 16 |
| flushMs | 1 to 200, the longest wait for a full batch | 50 |
| cacheMb | 0 to 1024 | 64 |
| codec | none, lz4, zstd | none |
