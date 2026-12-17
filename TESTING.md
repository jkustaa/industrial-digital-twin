# Verification record

## 0.2.0 · 17 December 2026

All 16 local Node tests passed, including hot reset inhibition. Both IronPLC harnesses passed. Use the same toolchain below. With the servers stopped, run `npm test`, `sh plc.sh`, `npm run sil`, `npm run benchmark` and `npm run compare`. The latter checks that recalculated data matches the file served by the browser. Review changes before regenerating with `node compare.js --write`.

The closed-loop harness feeds the previous plant speed back to Structured Text for 140 steps. It checks eleven state checkpoints, feeder gating, drive inhibition, E06, E01, moving reset inhibition through the plant interlocks, manual jog speed and coast. A separate inter-scan test clears the jam and requests reset before the VM can observe the alarm. It must still see the trip. The original eight-scan fixture remains independent. CI verifies a pinned Linux archive digest, runs both fixtures without pacing and checks Node tests and benchmark reproducibility. No timing threshold is enforced on shared runners.

Chrome passed the offline file, default HTTP and IronPLC HTTP scenarios locally. Start one service at a time with an idle plant. Use `node ui.cjs --plc` for the IronPLC service and `node ui.cjs` for the default. Tests also change the plotted profile, expand per-fault results and check 390 px overflow. Protocol tests now cover fragmented and combined Modbus frames, rejected writes, out-of-map and empty reads, invalid HTTP commands and cross-origin control rejection.

## 0.1.0 · historical checks

Intel-based Mac, macOS 14.8.9, Node 26.13.1. Run from the repository root with ports 18860, 18502, 18883 and 18480 free. Do not start a parallel demo while running protocol tests.

| Check | Local result |
|---|---|
| npm ci --ignore-scripts | 193 packages installed, npm reported zero known vulnerabilities at install time |
| npm test | 13 passed in 11.79 s, including ten trip/recovery paths, manual operation, hot reset inhibition and one multi-protocol restart test |
| sh plc.sh | Eight scheduled rounds, eight expected states in IronPLC 0.241.0 |
| Chrome via ui.cjs | File and HTTP modes passed start, moving workpieces, jam, recovery, jog and emergency checks. Mobile overflow checked at 390 px |
| Listening sockets | lsof showed only 127.0.0.1 for all four TCP ports |

The integration test launches child processes with an in-memory SQLite database. It checks HTTP header rejection, state changes, the speed register, OPC UA speed node, MQTT payload and database rows. It confirms failed reads after termination, waits for reconnection and repeats. It does not prove persistent database recovery, deterministic scan scheduling or resilience to malformed traffic.

## PLC test

Place a trusted matching ironplcc and ironplcvm pair in .runtime. On Intel macOS with GitHub CLI the tested toolchain is available from the IronPLC project. Verify downloaded archives against the project's checksums before unpacking.

```sh
mkdir -p .runtime
(cd .runtime && gh release download v0.241.0 -R ironplc/ironplc -p 'ironplcc-x86_64-macos.tar.gz*' && shasum -a 256 -c ironplcc-x86_64-macos.tar.gz.sha256 && tar xzf ironplcc-x86_64-macos.tar.gz)
sh plc.sh
```

The locally tested archive was fetched from the then-current release and its SHA-256 verified. Confirm the release tag spelling if downloading manually. The script compiles conveyor.st with test/scan.st. Scan inputs exercise start, target speed, emergency, inhibited restart, reset, jog, stop and drive trip. The VM runs a deterministic fixture, with no field I/O.

## Browser and CI

With Chrome installed and the local simulator at idle, run `node ui.cjs` with playwright-core available through NODE_PATH. This optional developer test uses a real Chrome installation. It takes a preview under .runtime and leaves the local simulation tripped. Stop the process when done. The original CI ran npm installation, Node tests and benchmark on Linux. Browser tests remain local. The Pages workflow requires deliberate manual dispatch. See [Actions](https://github.com/jkustaa/industrial-digital-twin/actions) for current run results.
