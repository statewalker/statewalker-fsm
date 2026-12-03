# Quantitative Analysis — Example Product (Meridian Systems IV)

_The house workbook, kept as an example of the format. Its figures belong to the example product
only._

## Terms

| Field            | Value                       | Unit  |
| ---------------- | --------------------------- | ----- |
| Product name        | Meridian Systems IV |       |
| Target size      | 600                         | m units |
| Error budget     | 2.0                         | %     |
| Coverage target | 20.0                        | %     |
| Threshold rate      | 8.0                         | %     |
| Team pledge      | 12.5                        | m units |

## Release history

| Product                      | Release | Committed (m units) | Planned (m units) | Shipped (m units) | Backlog (m units) | Ratio (x) | Shipped ratio (x) |
| ---------------------------- | ------- | ----------------- | --------------- | ------------------- | ----------- | -------- | ------- |
| Meridian Systems I   | 2009    | 210.0             | 205.3           | 412.9               | 4.1         | 2.03     | 2.01    |
| Meridian Systems II  | 2013    | 320.0             | 301.7           | 455.2               | 88.6        | 1.80     | 1.51    |
| Meridian Systems III | 2018    | 480.0             | 402.4           | 96.3                | 512.8       | 1.51     | 0.24    |

## Formulas

- Ratio = (Shipped + Backlog) / Planned
- Shipped ratio = Shipped / Planned

## Summary

| Metric          | Tab          | Formula                               | Unit  |
| --------------- | ------------ | ------------------------------------- | ----- |
| Pooled Ratio    | Release history | sum(Shipped + Backlog) / sum(Planned) | x     |
| Pooled Shipped ratio  | Release history | sum(Shipped) / sum(Planned)       | x     |
| Total committed | Release history | sum(Committed)                        | m units |
