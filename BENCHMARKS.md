# Measurements

[Raw run](results.txt) · Reproduce with `npm run benchmark`. Intel-based Mac, 8 GiB, Node 26.13.1. These are synthetic data and one workstation's measurements.

## Held-out detection

Training uses 50 healthy traces of 200 scans with seeds 1–50. The held-out generator uses non-overlapping seeds 1000–1739, with 40 episodes per class, variable warm-up and a wider load-noise distribution. Each trace ends at trip or 20 simulated seconds. Neither detector receives the injected fault label. The rule thresholds use the model's operating assumptions. The alternative fits per-channel means and population deviations on training only, floors deviation at 0.03 and triggers on any absolute standardized deviation above 3.5. Both treat missing temperature as abnormal.

| Method | True positive | False positive | Precision | Recall | Accuracy | Mean delay on detections |
|---|---:|---:|---:|---:|---:|---:|
| Fixed rules | 280 | 0 / 40 | 100% | 100% | 100% | 4.259 s |
| Standardized deviation | 280 | 20 / 40 | 93.33% | 100% | 93.75% | 0.939 s |

An episode counts once on the first flag. Delay starts at injection and includes the first 0.1 s scan. For gradual bearing wear, mean rule delay was 9.563 s versus 2.690 s. For drag the respective delays were 12.8 s and 3.1 s. The statistical detector suffers from repeated opportunities for false alarms under wider noise. These are binary anomaly results, not cause classification. The rules benefit from a known simulator and easily separated faults. The HMI uses rules and an exponentially smoothed vibration indicator. The standardized detector is an offline comparison. No field lifetime prediction was validated.

## Resources

Five batches of 100,000 fixed steps in one process took 40.76, 38.01, 45.54, 40.45 and 42.48 ms. Median 40.76 ms, range 38.01–45.54 ms. Benchmark process peak RSS was 60,216 KiB. No rendering, I/O or scheduled waiting is in that loop.

With all protocols enabled, two macOS ps snapshots of the Node server showed 217,792 and 190,188 KiB RSS and 0.3% and 0.2% CPU respectively. These spot readings exclude Chrome and test processes. They are not peak, steady-state or host totals. A live scan is scheduled at 10 Hz with no real-time guarantee.
